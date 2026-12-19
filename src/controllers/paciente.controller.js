import { Op } from 'sequelize';
import { Paciente, Usuario } from '../models/index.js';

// BE-4: GET /api/pacientes?q=...&dni=...
export const buscarPacientes = async (req, res) => {
    try {
        const { q, dni } = req.query;
        const where = {};

        if (dni && String(dni).trim()) {
            where.dni = {
                [Op.iLike]: `%${String(dni).trim()}%`,
            };
        } else if (q && String(q).trim()) {
            const termino = `%${String(q).trim()}%`;
            where[Op.or] = [
                { dni: { [Op.iLike]: termino } },
                { apellido: { [Op.iLike]: termino } },
                { nombre: { [Op.iLike]: termino } },
                { historia_clinica: { [Op.iLike]: termino } },
            ];
        }

        const pacientes = await Paciente.findAll({
            where,
            attributes: [
                'id',
                'dni',
                'nombre',
                'apellido',
                'fecha_nacimiento',
                'historia_clinica',
                'obra_social',
            ],
            include: [
                {
                    model: Usuario,
                    as: 'usuario',
                    attributes: ['email', 'activo'],
                    required: false,
                },
            ],
            order: [
                ['apellido', 'ASC'],
                ['nombre', 'ASC'],
            ],
            limit: 50,
        });

        return res.status(200).json({ pacientes });
    } catch (error) {
        console.error('Error en buscarPacientes:', error);
        return res.status(500).json({
            mensaje: 'Error al buscar pacientes.',
        });
    }
};
