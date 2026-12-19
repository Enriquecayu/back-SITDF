import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { sequelize, Usuario, Profesional } from './src/models/index.js';

const seedProfesionales = async () => {
    const t = await sequelize.transaction();
    try {
        await sequelize.authenticate();

        const usuariosIniciales = [
            {
                email: 'medico@hospital.com',
                password: 'Password123!',
                rol: 'MEDICO',
                nombre: 'Dr. Juan',
                apellido: 'Pérez',
                dni: '30111222',
                matricula: 'MP-1234',
                especialidad: 'Clínica Médica',
            },
            {
                email: 'farmaceutico@hospital.com',
                password: 'Password123!',
                rol: 'FARMACEUTICO',
                nombre: 'Farm. Ana',
                apellido: 'Gómez',
                dni: '32333444',
                matricula: 'MF-5678',
                especialidad: 'Farmacia Hospitalaria',
            },
        ];

        for (const item of usuariosIniciales) {
            const existe = await Usuario.findOne({ where: { email: item.email }, transaction: t });
            if (existe) {
                console.log(`Ya existe: ${item.email}`);
                continue;
            }

            const salt = await bcrypt.genSalt(10);
            const passwordHash = await bcrypt.hash(item.password, salt);

            const usuario = await Usuario.create(
                { email: item.email, password: passwordHash, rol: item.rol },
                { transaction: t }
            );

            await Profesional.create(
                {
                    usuario_id: usuario.id,
                    nombre: item.nombre,
                    apellido: item.apellido,
                    dni: item.dni,
                    matricula: item.matricula,
                    especialidad: item.especialidad,
                },
                { transaction: t }
            );

            console.log(`Creado ${item.rol}: ${item.email}`);
        }

        await t.commit();
        process.exit(0);
    } catch (error) {
        await t.rollback();
        console.error('Error en seed:', error);
        process.exit(1);
    }
};

seedProfesionales();
