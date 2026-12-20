import { Op, fn, col } from 'sequelize';
import { Lote, Medicamento, Dispensacion } from '../models/index.js';
import { obtenerHoyLocalISO } from '../utils/loteEstado.js';

export const listarLotes = async (req, res) => {
    try {
        const [lotes, totalesPorLote] = await Promise.all([
            Lote.findAll({
                include: [
                    {
                        model: Medicamento,
                        as: 'medicamento',
                        attributes: [
                            'id',
                            'codigo_vademecum',
                            'nombre_comercial',
                            'principio_activo',
                            'concentracion',
                        ],
                    },
                ],
                order: [['fecha_vencimiento', 'ASC']],
            }),
            Dispensacion.findAll({
                attributes: [
                    'lote_id',
                    [fn('COALESCE', fn('SUM', col('cantidad_entregada')), 0), 'total_dispensado'],
                ],
                group: ['lote_id'],
                raw: true,
            }),
        ]);

        const mapaDispensado = new Map(
            totalesPorLote.map((row) => [row.lote_id, Number(row.total_dispensado ?? 0)])
        );

        const lotesEnriquecidos = lotes.map((lote) => {
            const plain = lote.toJSON();
            const disponible = Number(plain.cantidad_disponible ?? 0);
            const totalDispensado = mapaDispensado.get(plain.id) ?? 0;

            return {
                ...plain,
                total_dispensado: totalDispensado,
                cantidad_inicial: disponible + totalDispensado,
            };
        });

        return res.status(200).json({
            ok: true,
            total: lotesEnriquecidos.length,
            lotes: lotesEnriquecidos,
        });
    } catch (error) {
        console.error('Error en listarLotes:', error);
        return res.status(500).json({ ok: false, error: 'Error al listar lotes.' });
    }
};

export const crearLote = async (req, res) => {
    try {
        const { numero_lote, fecha_vencimiento, cantidad_disponible, medicamento_id } = req.body;

        if (
            !numero_lote ||
            !fecha_vencimiento ||
            cantidad_disponible === undefined ||
            !medicamento_id
        ) {
            return res.status(400).json({
                ok: false,
                error: 'numero_lote, fecha_vencimiento, cantidad_disponible y medicamento_id son obligatorios.',
            });
        }

        const cantidad = Number(cantidad_disponible);
        if (!Number.isInteger(cantidad) || cantidad < 0) {
            return res.status(400).json({
                ok: false,
                error: 'cantidad_disponible debe ser un entero mayor o igual a 0.',
            });
        }

        const medicamento = await Medicamento.findByPk(medicamento_id);
        if (!medicamento) {
            return res.status(404).json({
                ok: false,
                error: 'El medicamento indicado no existe.',
            });
        }

        const loteExistente = await Lote.findOne({ where: { numero_lote } });
        if (loteExistente) {
            return res.status(409).json({
                ok: false,
                error: 'Ya existe un lote con ese número.',
            });
        }

        // El hook de Lote calcula estado automáticamente (VENCIDO / AGOTADO / DISPONIBLE)
        const lote = await Lote.create({
            numero_lote,
            fecha_vencimiento,
            cantidad_disponible: cantidad,
            medicamento_id,
        });

        return res.status(201).json({
            ok: true,
            mensaje: 'Lote registrado correctamente.',
            lote,
        });
    } catch (error) {
        console.error('Error en crearLote:', error);
        if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({
                ok: false,
                error: error.errors?.[0]?.message || 'Datos de lote inválidos.',
            });
        }
        return res.status(500).json({
            ok: false,
            error: 'Error al registrar el lote.',
            detalle: error.message,
        });
    }
};

export const actualizarEstadoLote = async (req, res) => {
    return res.status(409).json({
        ok: false,
        error: 'El estado del lote es automático (DISPONIBLE, AGOTADO o VENCIDO) y no se modifica manualmente.',
    });
};

export const obtenerAlertasInventario = async (req, res) => {
    try {
        const diasAlerta = Math.max(1, Number(req.query.dias) || 30);
        const umbralStock = Math.max(0, Number(req.query.umbral) || 0);

        const hoyISO = obtenerHoyLocalISO();
        const [y, m, d] = hoyISO.split('-').map(Number);
        const limiteDate = new Date(y, m - 1, d + diasAlerta);
        const limiteISO = [
            limiteDate.getFullYear(),
            String(limiteDate.getMonth() + 1).padStart(2, '0'),
            String(limiteDate.getDate()).padStart(2, '0'),
        ].join('-');

        const lotesVencidos = await Lote.findAll({
            where: {
                fecha_vencimiento: { [Op.lt]: hoyISO },
                estado: { [Op.ne]: 'AGOTADO' },
            },
            include: [
                {
                    model: Medicamento,
                    as: 'medicamento',
                    attributes: ['id', 'codigo_vademecum', 'nombre_comercial', 'concentracion', 'stock_minimo'],
                },
            ],
            order: [['fecha_vencimiento', 'ASC']],
        });

        const lotesProximosAVencer = await Lote.findAll({
            where: {
                estado: 'DISPONIBLE',
                cantidad_disponible: { [Op.gt]: 0 },
                fecha_vencimiento: {
                    [Op.gte]: hoyISO,
                    [Op.lte]: limiteISO,
                },
            },
            include: [
                {
                    model: Medicamento,
                    as: 'medicamento',
                    attributes: ['id', 'codigo_vademecum', 'nombre_comercial', 'concentracion', 'stock_minimo'],
                },
            ],
            order: [['fecha_vencimiento', 'ASC']],
        });

        const medicamentos = await Medicamento.findAll({
            include: [
                {
                    model: Lote,
                    as: 'lotes',
                    required: false,
                    attributes: ['id', 'numero_lote', 'fecha_vencimiento', 'cantidad_disponible', 'estado'],
                    where: {
                        estado: 'DISPONIBLE',
                        fecha_vencimiento: { [Op.gte]: hoyISO },
                    },
                },
            ],
            order: [['nombre_comercial', 'ASC']],
        });

        const medicamentosStockBajo = medicamentos
            .map((med) => {
                const stockVigente = (med.lotes || []).reduce(
                    (acc, l) => acc + Number(l.cantidad_disponible ?? 0),
                    0
                );
                const stockMinimo = Number(med.stock_minimo ?? 0);
                const topeAlerta = stockMinimo + umbralStock;

                return {
                    id: med.id,
                    codigo_vademecum: med.codigo_vademecum,
                    nombre_comercial: med.nombre_comercial,
                    principio_activo: med.principio_activo,
                    concentracion: med.concentracion,
                    stock_minimo: stockMinimo,
                    stock_vigente: stockVigente,
                    tope_alerta: topeAlerta,
                    estado_stock:
                        stockVigente === 0
                            ? 'SIN_STOCK'
                            : stockVigente < stockMinimo
                                ? 'CRITICO'
                                : 'PROXIMO_A_MINIMO',
                };
            })
            .filter((item) => item.stock_vigente <= item.tope_alerta);

        return res.status(200).json({
            ok: true,
            parametros: { dias_vencimiento: diasAlerta, umbral_extra: umbralStock },
            resumen: {
                vencidos: lotesVencidos.length,
                proximos_a_vencer: lotesProximosAVencer.length,
                stock_bajo: medicamentosStockBajo.length,
            },
            lotes_vencidos: lotesVencidos,
            lotes_proximos_a_vencer: lotesProximosAVencer,
            medicamentos_stock_bajo: medicamentosStockBajo,
        });
    } catch (error) {
        console.error('Error en obtenerAlertasInventario:', error);
        return res.status(500).json({
            ok: false,
            error: 'Error al consultar las alertas de inventario.',
            detalle: error.message,
        });
    }
};
