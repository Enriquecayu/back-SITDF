import { Medicamento, Lote } from '../models/index.js';
import { Op } from 'sequelize';

export const listarMedicamentos = async (req, res) => {
    try {
        const medicamentos = await Medicamento.findAll({
            include: [
                {
                    model: Lote,
                    as: 'lotes',
                    attributes: ['id', 'numero_lote', 'fecha_vencimiento', 'cantidad_disponible', 'estado'],
                },
            ],
            order: [['nombre_comercial', 'ASC']],
        });

        return res.status(200).json({ ok: true, total: medicamentos.length, medicamentos });
    } catch (error) {
        console.error('Error en listarMedicamentos:', error);
        return res.status(500).json({ ok: false, error: 'Error al listar medicamentos.' });
    }
};

export const obtenerMedicamentoPorId = async (req, res) => {
    try {
        const { id } = req.params;
        const medicamento = await Medicamento.findByPk(id, {
            include: [{ model: Lote, as: 'lotes' }],
        });

        if (!medicamento) {
            return res.status(404).json({ ok: false, error: 'Medicamento no encontrado.' });
        }

        return res.status(200).json({ ok: true, medicamento });
    } catch (error) {
        console.error('Error en obtenerMedicamentoPorId:', error);
        return res.status(500).json({ ok: false, error: 'Error al obtener el medicamento.' });
    }
};

export const crearMedicamento = async (req, res) => {
    try {
        const {
            codigo_vademecum,
            principio_activo,
            nombre_comercial,
            concentracion,
            forma_farmaceutica,
            stock_minimo,
        } = req.body;

        if (!codigo_vademecum || !principio_activo || !nombre_comercial || !concentracion || !forma_farmaceutica) {
            return res.status(400).json({
                ok: false,
                error: 'Todos los campos obligatorios del medicamento deben ser completados.',
            });
        }

        const existe = await Medicamento.findOne({ where: { codigo_vademecum } });
        if (existe) {
            return res.status(409).json({
                ok: false,
                error: 'Ya existe un medicamento con ese código de vademécum.',
            });
        }

        const medicamento = await Medicamento.create({
            codigo_vademecum,
            principio_activo,
            nombre_comercial,
            concentracion,
            forma_farmaceutica,
            stock_minimo: stock_minimo ?? 0,
        });

        return res.status(201).json({
            ok: true,
            mensaje: 'Medicamento registrado correctamente.',
            medicamento,
        });
    } catch (error) {
        console.error('Error en crearMedicamento:', error);
        return res.status(500).json({
            ok: false,
            error: 'Error al crear el medicamento.',
            detalle: error.message,
        });
    }
};
