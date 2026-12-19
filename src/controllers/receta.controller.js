import { Op } from 'sequelize';
import {
    sequelize,
    Receta,
    DetalleReceta,
    Paciente,
    Profesional,
    Medicamento,
} from '../models/index.js';

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const TRANSICIONES_VALIDAS = {
    EMITIDA: ['PARCIAL', 'DISPENSADA', 'VENCIDA', 'ANULADA'],
    PARCIAL: ['DISPENSADA', 'VENCIDA', 'ANULADA'],
    DISPENSADA: [],
    VENCIDA: [],
    ANULADA: [],
};

const INCLUDE_RECETA = [
    { model: Paciente, as: 'paciente' },
    { model: Profesional, as: 'medico' },
    {
        model: DetalleReceta,
        as: 'detalles',
        include: [{ model: Medicamento, as: 'medicamento' }],
    },
];

// BE-1: POST /api/recetas
export const crearReceta = async (req, res) => {
    const t = await sequelize.transaction();

    try {
        const {
            paciente_id,
            codigo_receta,
            fecha_vencimiento,
            observaciones,
            detalles,
        } = req.body;

        if (!paciente_id || !codigo_receta || !fecha_vencimiento) {
            await t.rollback();
            return res.status(400).json({
                mensaje: 'Faltan datos obligatorios: paciente_id, codigo_receta o fecha_vencimiento.',
            });
        }

        if (!Array.isArray(detalles) || detalles.length === 0) {
            await t.rollback();
            return res.status(400).json({
                mensaje: 'La receta debe incluir al menos un medicamento en detalles.',
            });
        }

        const vencimiento = new Date(fecha_vencimiento);
        if (Number.isNaN(vencimiento.getTime()) || vencimiento <= new Date()) {
            await t.rollback();
            return res.status(400).json({
                mensaje: 'La fecha de vencimiento debe ser una fecha futura válida.',
            });
        }

        const profesional = await Profesional.findOne({
            where: { usuario_id: req.usuario?.id },
            transaction: t,
        });

        if (!profesional) {
            await t.rollback();
            return res.status(403).json({
                mensaje: 'El usuario autenticado no tiene un perfil profesional habilitado.',
            });
        }

        const paciente = await Paciente.findByPk(paciente_id, { transaction: t });
        if (!paciente) {
            await t.rollback();
            return res.status(404).json({
                mensaje: 'El paciente indicado no existe.',
            });
        }

        const codigoNormalizado = String(codigo_receta).trim().toUpperCase();
        const existente = await Receta.findOne({
            where: { codigo_receta: codigoNormalizado },
            transaction: t,
        });

        if (existente) {
            await t.rollback();
            return res.status(409).json({
                mensaje: `Ya existe una receta registrada con el código ${codigoNormalizado}.`,
            });
        }

        const medicamentoIds = [
            ...new Set(detalles.map((d) => String(d.medicamento_id || '').trim())),
        ];

        if (medicamentoIds.some((id) => !UUID_REGEX.test(id))) {
            await t.rollback();
            return res.status(400).json({
                mensaje: 'Uno o más medicamento_id no tienen un formato UUID válido.',
            });
        }

        const medicamentosDB = await Medicamento.findAll({
            where: { id: medicamentoIds },
            transaction: t,
        });

        if (medicamentosDB.length !== medicamentoIds.length) {
            await t.rollback();
            return res.status(400).json({
                mensaje: 'Uno o más medicamentos indicados no existen en el catálogo.',
            });
        }

        for (const item of detalles) {
            const cantidad = Number(item.cantidad_prescrita);
            if (!item.medicamento_id || !Number.isInteger(cantidad) || cantidad < 1) {
                await t.rollback();
                return res.status(400).json({
                    mensaje: 'Cada detalle debe tener medicamento_id y cantidad_prescrita entera >= 1.',
                });
            }
            if (!item.posologia || !String(item.posologia).trim()) {
                await t.rollback();
                return res.status(400).json({
                    mensaje: 'Cada detalle debe especificar la posología.',
                });
            }
        }

        const receta = await Receta.create(
            {
                codigo_receta: codigoNormalizado,
                paciente_id,
                medico_id: profesional.id,
                fecha_emision: new Date(),
                fecha_vencimiento: vencimiento,
                estado: 'EMITIDA',
                observaciones: observaciones?.trim() || null,
            },
            { transaction: t }
        );

        const filasDetalle = detalles.map((item) => ({
            receta_id: receta.id,
            medicamento_id: String(item.medicamento_id).trim(),
            cantidad_prescrita: Number(item.cantidad_prescrita),
            cantidad_retirada: 0,
            posologia: String(item.posologia).trim(),
            indicaciones: item.indicaciones?.trim() || null,
        }));

        await DetalleReceta.bulkCreate(filasDetalle, { transaction: t });
        await t.commit();

        const recetaCreada = await Receta.findByPk(receta.id, {
            include: INCLUDE_RECETA,
        });

        return res.status(201).json({
            mensaje: 'Receta emitida correctamente.',
            receta: recetaCreada,
        });
    } catch (error) {
        await t.rollback();

        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({ mensaje: 'El código de receta ya está en uso.' });
        }
        if (
            error.name === 'SequelizeValidationError' ||
            error.name === 'SequelizeForeignKeyConstraintError'
        ) {
            return res.status(400).json({
                mensaje: 'Datos inválidos o referencia inexistente al registrar la receta.',
            });
        }

        console.error('Error en crearReceta:', error);
        return res.status(500).json({ mensaje: 'Error interno al emitir la receta.' });
    }
};

// BE-2: GET /api/recetas?dni=...&codigo_receta=...
export const listarRecetas = async (req, res) => {
    try {
        const { dni, codigo_receta } = req.query;
        const whereReceta = {};
        const wherePaciente = {};

        if (codigo_receta && String(codigo_receta).trim()) {
            whereReceta.codigo_receta = {
                [Op.iLike]: `%${String(codigo_receta).trim()}%`,
            };
        }

        if (dni && String(dni).trim()) {
            wherePaciente.dni = String(dni).trim();
        }

        const recetas = await Receta.findAll({
            where: whereReceta,
            include: [
                {
                    model: Paciente,
                    as: 'paciente',
                    where: Object.keys(wherePaciente).length ? wherePaciente : undefined,
                    required: Object.keys(wherePaciente).length > 0,
                },
                { model: Profesional, as: 'medico' },
                {
                    model: DetalleReceta,
                    as: 'detalles',
                    include: [{ model: Medicamento, as: 'medicamento' }],
                },
            ],
            order: [['createdAt', 'DESC']],
        });

        return res.status(200).json({ recetas });
    } catch (error) {
        console.error('Error en listarRecetas:', error);
        return res.status(500).json({ mensaje: 'Error al consultar las recetas.' });
    }
};

// BE-2: GET /api/recetas/:id
export const obtenerRecetaPorId = async (req, res) => {
    try {
        const receta = await Receta.findByPk(req.params.id, {
            include: INCLUDE_RECETA,
        });

        if (!receta) {
            return res.status(404).json({ mensaje: 'Receta no encontrada.' });
        }

        return res.status(200).json({ receta });
    } catch (error) {
        console.error('Error en obtenerRecetaPorId:', error);
        return res.status(500).json({ mensaje: 'Error al obtener la receta.' });
    }
};

// BE-5: GET /api/recetas/mias (solo PACIENTE, derivado del token)
export const listarMisRecetas = async (req, res) => {
    try {
        const paciente = await Paciente.findOne({
            where: { usuario_id: req.usuario?.id },
        });

        if (!paciente) {
            return res.status(404).json({
                mensaje: 'No se encontró un perfil de paciente asociado a tu usuario.',
            });
        }

        const recetas = await Receta.findAll({
            where: { paciente_id: paciente.id },
            include: INCLUDE_RECETA,
            order: [['createdAt', 'DESC']],
        });

        return res.status(200).json({ recetas });
    } catch (error) {
        console.error('Error en listarMisRecetas:', error);
        return res.status(500).json({ mensaje: 'Error al consultar tus recetas.' });
    }
};

// BE-3: PATCH /api/recetas/:id/estado
export const cambiarEstadoReceta = async (req, res) => {
    try {
        const { estado } = req.body;
        const rol = req.usuario?.rol;

        if (!estado || !Object.prototype.hasOwnProperty.call(TRANSICIONES_VALIDAS, estado)) {
            return res.status(400).json({ mensaje: 'Estado de receta inválido.' });
        }

        const receta = await Receta.findByPk(req.params.id);

        if (!receta) {
            return res.status(404).json({ mensaje: 'Receta no encontrada.' });
        }

        if (rol === 'MEDICO') {
            if (estado !== 'ANULADA') {
                return res.status(403).json({
                    mensaje: 'El médico solo puede marcar una receta como ANULADA.',
                });
            }

            const profesional = await Profesional.findOne({
                where: { usuario_id: req.usuario?.id },
            });

            if (!profesional || receta.medico_id !== profesional.id) {
                return res.status(403).json({
                    mensaje: 'Solo podés anular recetas emitidas por tu perfil profesional.',
                });
            }
        }

        const permitidos = TRANSICIONES_VALIDAS[receta.estado] || [];
        if (!permitidos.includes(estado)) {
            return res.status(409).json({
                mensaje: `No se puede cambiar una receta de ${receta.estado} a ${estado}.`,
            });
        }

        receta.estado = estado;
        await receta.save();

        return res.status(200).json({
            mensaje: 'Estado de la receta actualizado.',
            receta,
        });
    } catch (error) {
        console.error('Error en cambiarEstadoReceta:', error);
        return res.status(500).json({ mensaje: 'Error al actualizar el estado.' });
    }
};