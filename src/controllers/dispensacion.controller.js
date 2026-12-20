import { Op } from 'sequelize';
import {
    sequelize,
    Receta,
    DetalleReceta,
    Medicamento,
    Paciente,
    Profesional,
    Lote,
    Dispensacion,
} from '../models/index.js';
import { obtenerHoyLocalISO } from '../utils/loteEstado.js';

const ESTADOS_NO_DISPENSABLES = ['VENCIDA', 'ANULADA', 'DISPENSADA'];

const normalizarDni = (dni) => String(dni ?? '').replace(/\D+/g, '').trim();

export const dispensarReceta = async (req, res) => {
    const t = await sequelize.transaction();

    try {
        const {
            receta_id,
            detalle_receta_id,
            cantidad_entregada,
            dni_retira,
            es_titular = true,
        } = req.body;

        const cantidadSolicitada = Number(cantidad_entregada);
        const dniLimpio = String(dni_retira ?? '').trim();

        if (!receta_id || !detalle_receta_id || !dniLimpio) {
            await t.rollback();
            return res.status(400).json({
                ok: false,
                error: 'receta_id, detalle_receta_id y dni_retira son obligatorios.',
            });
        }

        if (!Number.isInteger(cantidadSolicitada) || cantidadSolicitada <= 0) {
            await t.rollback();
            return res.status(400).json({
                ok: false,
                error: 'cantidad_entregada debe ser un entero mayor a 0.',
            });
        }

        // Resolver perfil profesional del farmacéutico autenticado
        const usuarioId = req.usuario?.id ?? req.user?.id ?? null;
        const profesional = usuarioId
            ? await Profesional.findOne({
                where: { usuario_id: usuarioId },
                transaction: t,
            })
            : null;

        if (!profesional) {
            await t.rollback();
            return res.status(409).json({
                ok: false,
                error: 'El usuario farmacéutico no tiene un perfil profesional asociado.',
            });
        }

        // 1. Bloquear solo la fila de Receta (evita FOR UPDATE sobre LEFT OUTER JOIN en PG)
        const receta = await Receta.findByPk(receta_id, {
            transaction: t,
            lock: t.LOCK.UPDATE,
        });

        if (!receta) {
            await t.rollback();
            return res.status(404).json({ ok: false, error: 'Receta no encontrada.' });
        }

        const [paciente, detalles] = await Promise.all([
            Paciente.findByPk(receta.paciente_id, { transaction: t }),
            DetalleReceta.findAll({
                where: { receta_id: receta.id },
                include: [{ model: Medicamento, as: 'medicamento' }],
                transaction: t,
            }),
        ]);

        // 2. Validar vencimiento por fecha (hora local)
        const hoyISO = obtenerHoyLocalISO();
        if (receta.fecha_vencimiento && String(receta.fecha_vencimiento).slice(0, 10) < hoyISO) {
            if (receta.estado !== 'VENCIDA' && receta.estado !== 'DISPENSADA' && receta.estado !== 'ANULADA') {
                receta.estado = 'VENCIDA';
                await receta.save({ transaction: t });
            }
            await t.rollback();
            return res.status(409).json({
                ok: false,
                error: 'La receta se encuentra vencida y no puede dispensarse.',
            });
        }

        // 3. Validar estado de la receta
        if (ESTADOS_NO_DISPENSABLES.includes(receta.estado)) {
            await t.rollback();
            return res.status(409).json({
                ok: false,
                error: `No se puede dispensar una receta en estado ${receta.estado}.`,
            });
        }

        // 4. Validar titularidad si corresponde
        const esTitularBool = Boolean(es_titular);
        const dniPacienteNorm = normalizarDni(paciente?.dni);
        const dniRetiraNorm = normalizarDni(dniLimpio);

        if (esTitularBool && dniPacienteNorm && dniPacienteNorm !== dniRetiraNorm) {
            await t.rollback();
            return res.status(400).json({
                ok: false,
                error:
                    'El DNI ingresado no coincide con el titular de la receta. Desmarque retiro titular si retira un tercero.',
            });
        }

        // 5. Ubicar y bloquear el detalle de receta
        const detalle = await DetalleReceta.findOne({
            where: { id: detalle_receta_id, receta_id: receta.id },
            transaction: t,
            lock: t.LOCK.UPDATE,
        });

        if (!detalle) {
            await t.rollback();
            return res.status(404).json({
                ok: false,
                error: 'El ítem de receta indicado no pertenece a esta receta.',
            });
        }

        const prescrita = Number(detalle.cantidad_prescrita ?? 0);
        const retiradaActual = Number(detalle.cantidad_retirada ?? 0);
        const saldoPendiente = Math.max(0, prescrita - retiradaActual);

        if (saldoPendiente <= 0) {
            await t.rollback();
            return res.status(409).json({
                ok: false,
                error: 'Este medicamento ya fue dispensado en su totalidad.',
            });
        }

        if (cantidadSolicitada > saldoPendiente) {
            await t.rollback();
            return res.status(400).json({
                ok: false,
                error: `La cantidad solicitada (${cantidadSolicitada}) supera el saldo pendiente (${saldoPendiente}).`,
            });
        }

        // 6. Buscar lotes disponibles vigentes ordenados por FEFO y bloquearlos
        const lotes = await Lote.findAll({
            where: {
                medicamento_id: detalle.medicamento_id,
                estado: 'DISPONIBLE',
                cantidad_disponible: { [Op.gt]: 0 },
                fecha_vencimiento: { [Op.gte]: hoyISO },
            },
            order: [['fecha_vencimiento', 'ASC'], ['createdAt', 'ASC']],
            transaction: t,
            lock: t.LOCK.UPDATE,
        });

        const stockTotalDisponible = lotes.reduce(
            (acc, l) => acc + Number(l.cantidad_disponible ?? 0),
            0
        );

        if (stockTotalDisponible < cantidadSolicitada) {
            await t.rollback();
            return res.status(409).json({
                ok: false,
                error: `Stock insuficiente en lotes vigentes. Disponible: ${stockTotalDisponible}, solicitado: ${cantidadSolicitada}.`,
            });
        }

        // 7. Descontar bajo regla FEFO y registrar movimientos
        let restantePorEntregar = cantidadSolicitada;
        const lotesDescontados = [];

        for (const lote of lotes) {
            if (restantePorEntregar <= 0) break;

            const disponibleLote = Number(lote.cantidad_disponible ?? 0);
            if (disponibleLote <= 0) continue;

            const aDescontar = Math.min(disponibleLote, restantePorEntregar);
            const nuevoStockLote = disponibleLote - aDescontar;

            lote.cantidad_disponible = nuevoStockLote;
            if (nuevoStockLote <= 0) {
                lote.estado = 'AGOTADO';
                lote.changed('estado', true);
            }
            await lote.save({ transaction: t });

            const dispensacion = await Dispensacion.create(
                {
                    receta_id: receta.id,
                    detalle_receta_id: detalle.id,
                    lote_id: lote.id,
                    farmaceutico_id: profesional.id,
                    cantidad_entregada: aDescontar,
                    dni_retira: dniLimpio,
                    es_titular: esTitularBool,
                    fecha_dispensacion: new Date(),
                },
                { transaction: t }
            );

            lotesDescontados.push({
                dispensacion_id: dispensacion.id,
                lote_id: lote.id,
                numero_lote: lote.numero_lote,
                fecha_vencimiento: lote.fecha_vencimiento,
                cantidad_entregada: aDescontar,
                stock_restante_lote: nuevoStockLote,
                estado_lote: lote.estado,
            });

            restantePorEntregar -= aDescontar;
        }

        // 8. Actualizar cantidad retirada del detalle
        const nuevaCantidadRetirada = retiradaActual + cantidadSolicitada;
        detalle.cantidad_retirada = nuevaCantidadRetirada;
        await detalle.save({ transaction: t });

        // 9. Recalcular estado global de la receta según todos sus detalles
        const detallesActualizados = await DetalleReceta.findAll({
            where: { receta_id: receta.id },
            transaction: t,
        });

        const todoDispensado = detallesActualizados.every(
            (d) => Number(d.cantidad_retirada ?? 0) >= Number(d.cantidad_prescrita ?? 0)
        );
        const algoDispensado = detallesActualizados.some(
            (d) => Number(d.cantidad_retirada ?? 0) > 0
        );

        let nuevoEstadoReceta = receta.estado;
        if (todoDispensado) {
            nuevoEstadoReceta = 'DISPENSADA';
        } else if (algoDispensado) {
            nuevoEstadoReceta = 'PARCIAL';
        }

        if (receta.estado !== nuevoEstadoReceta) {
            receta.estado = nuevoEstadoReceta;
            await receta.save({ transaction: t });
        }

        await t.commit();

        const nuevoSaldoPendiente = Math.max(
            0,
            Number(detalle.cantidad_prescrita ?? 0) - Number(detalle.cantidad_retirada ?? 0)
        );

        const medicamentoInfo =
            detalles.find((d) => d.id === detalle.id)?.medicamento || null;

        return res.status(201).json({
            ok: true,
            message: 'Dispensación registrada correctamente bajo regla FEFO.',
            receta_id: receta.id,
            codigo_receta: receta.codigo_receta,
            estado_receta: receta.estado,
            detalle_receta_id: detalle.id,
            medicamento: medicamentoInfo
                ? {
                    id: medicamentoInfo.id,
                    nombre_comercial: medicamentoInfo.nombre_comercial,
                    concentracion: medicamentoInfo.concentracion,
                }
                : null,
            cantidad_entregada: cantidadSolicitada,
            cantidad_retirada_total: nuevaCantidadRetirada,
            saldo_pendiente: nuevoSaldoPendiente,
            lotes_descontados: lotesDescontados,
        });
    } catch (error) {
        await t.rollback();
        console.error('Error en dispensarReceta:', error);
        return res.status(500).json({
            ok: false,
            error: 'Error interno al procesar la dispensación.',
            detalle: error.message,
        });
    }
};

export const listarDispensacionesPorReceta = async (req, res) => {
    try {
        const { recetaId } = req.params;

        const dispensaciones = await Dispensacion.findAll({
            where: { receta_id: recetaId },
            include: [
                {
                    model: Lote,
                    as: 'lote',
                    attributes: ['id', 'numero_lote', 'fecha_vencimiento', 'estado', 'medicamento_id'],
                    include: [
                        {
                            model: Medicamento,
                            as: 'medicamento',
                            attributes: ['id', 'nombre_comercial', 'concentracion', 'codigo_vademecum'],
                        },
                    ],
                },
            ],
            order: [['fecha_dispensacion', 'DESC'], ['createdAt', 'DESC']],
        });

        return res.status(200).json(dispensaciones);
    } catch (error) {
        console.error('Error en listarDispensacionesPorReceta:', error);
        return res.status(500).json({
            ok: false,
            error: 'Error al consultar el historial de dispensaciones.',
        });
    }
};
