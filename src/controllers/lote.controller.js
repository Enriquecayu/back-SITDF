import { Lote, Medicamento } from '../models/index.js';

const ESTADOS_LOTE = Lote.getAttributes().estado.values;

export const listarLotes = async (req, res) => {
    try {
        const lotes = await Lote.findAll({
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
        });

        return res.status(200).json({ ok: true, total: lotes.length, lotes });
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

        const estado = cantidad === 0 ? 'AGOTADO' : 'DISPONIBLE';

        const lote = await Lote.create({
            numero_lote,
            fecha_vencimiento,
            cantidad_disponible: cantidad,
            estado,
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
    try {
        const { id } = req.params;
        const { estado } = req.body;

        if (!estado || !ESTADOS_LOTE.includes(estado)) {
            return res.status(400).json({
                ok: false,
                error: `Estado de lote inválido. Valores permitidos: ${ESTADOS_LOTE.join(', ')}.`,
            });
        }

        const lote = await Lote.findByPk(id);
        if (!lote) {
            return res.status(404).json({ ok: false, error: 'Lote no encontrado.' });
        }

        if (estado === 'DISPONIBLE' && lote.cantidad_disponible <= 0) {
            return res.status(400).json({
                ok: false,
                error: 'No podés marcar como DISPONIBLE un lote sin stock.',
            });
        }

        lote.estado = estado;
        await lote.save();

        return res.status(200).json({
            ok: true,
            mensaje: 'Estado del lote actualizado correctamente.',
            lote,
        });
    } catch (error) {
        console.error('Error en actualizarEstadoLote:', error);
        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({
                ok: false,
                error: error.errors?.[0]?.message || 'Estado inválido.',
            });
        }
        return res.status(500).json({
            ok: false,
            error: 'Error al actualizar el estado del lote.',
        });
    }
};
