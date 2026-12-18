import { Lote, Medicamento } from '../models/index.js';

export const listarLotes = async (req, res) => {
    try {
        const lotes = await Lote.findAll({
            include: [
                {
                    model: Medicamento,
                    as: 'medicamento',
                    attributes: ['id', 'codigo_vademecum', 'nombre_comercial', 'principio_activo', 'concentracion'],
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

        if (!numero_lote || !fecha_vencimiento || cantidad_disponible === undefined || !medicamento_id) {
            return res.status(400).json({
                ok: false,
                error: 'numero_lote, fecha_vencimiento, cantidad_disponible y medicamento_id son obligatorios.',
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

        const estado = Number(cantidad_disponible) === 0 ? 'AGOTADO' : 'DISPONIBLE';

        const lote = await Lote.create({
            numero_lote,
            fecha_vencimiento,
            cantidad_disponible,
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
        return res.status(500).json({
            ok: false,
            error: 'Error al registrar el lote.',
            detalle: error.message,
        });
    }
};
