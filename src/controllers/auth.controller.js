import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { sequelize, Usuario, Paciente, Profesional } from '../models/index.js';

const ROLES_PROFESIONAL = ['MEDICO', 'FARMACEUTICO'];

const formatearUsuario = (usuario) => {
    const perfil = ROLES_PROFESIONAL.includes(usuario.rol)
        ? usuario.profesional
        : usuario.paciente;

    return {
        id: usuario.id,
        email: usuario.email,
        rol: usuario.rol,
        activo: usuario.activo,
        nombre: perfil?.nombre ?? null,
        apellido: perfil?.apellido ?? null,
        dni: perfil?.dni ?? null,
        matricula: ROLES_PROFESIONAL.includes(usuario.rol) ? (perfil?.matricula ?? null) : undefined,
        perfilId: perfil?.id ?? null,
    };
};

export const register = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const {
            nombre,
            apellido,
            fecha_nacimiento,
            historia_clinica,
            obra_social,
            email,
            password,
            dni,
        } = req.body;

        if (
            !nombre ||
            !apellido ||
            !fecha_nacimiento ||
            !historia_clinica ||
            !email ||
            !password ||
            !dni
        ) {
            await t.rollback();
            return res.status(400).json({
                ok: false,
                error: 'Nombre, apellido, fecha de nacimiento, historia clínica, email, contraseña y DNI son obligatorios.',
            });
        }

        if (await Usuario.findOne({ where: { email }, transaction: t })) {
            await t.rollback();
            return res.status(409).json({ ok: false, error: 'El correo electrónico ya está registrado.' });
        }

        const dniEnPaciente = await Paciente.findOne({ where: { dni }, transaction: t });
        const dniEnProfesional = await Profesional.findOne({ where: { dni }, transaction: t });
        if (dniEnPaciente || dniEnProfesional) {
            await t.rollback();
            return res.status(409).json({ ok: false, error: 'El DNI ya se encuentra registrado.' });
        }

        if (await Paciente.findOne({ where: { historia_clinica }, transaction: t })) {
            await t.rollback();
            return res.status(409).json({ ok: false, error: 'La historia clínica ya está registrada.' });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const nuevoUsuario = await Usuario.create(
            { email, password: passwordHash, rol: 'PACIENTE' },
            { transaction: t }
        );

        const perfilCreado = await Paciente.create(
            {
                usuario_id: nuevoUsuario.id,
                nombre: nombre.trim(),
                apellido: apellido.trim(),
                fecha_nacimiento,
                historia_clinica: historia_clinica.trim(),
                obra_social: obra_social?.trim() || null,
                dni: dni.trim(),
            },
            { transaction: t }
        );
        nuevoUsuario.setDataValue('paciente', perfilCreado);

        await t.commit();

        return res.status(201).json({
            ok: true,
            mensaje: 'Paciente registrado correctamente.',
            usuario: formatearUsuario(nuevoUsuario),
        });
    } catch (error) {
        await t.rollback();
        console.error('Error en register:', error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                ok: false,
                error: error.errors?.[0]?.message || 'Ya existe un registro con esos datos únicos.',
            });
        }
        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({
                ok: false,
                error: error.errors?.[0]?.message || 'Datos de paciente inválidos.',
            });
        }
        return res.status(500).json({
            ok: false,
            error: 'Error al registrar el paciente.',
            detalle: error.message,
        });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ ok: false, error: 'Debe ingresar email y contraseña.' });
        }

        const usuario = await Usuario.findOne({
            where: { email },
            include: [
                { model: Paciente, as: 'paciente' },
                { model: Profesional, as: 'profesional' },
            ],
        });

        if (!usuario || !(await bcrypt.compare(password, usuario.password))) {
            return res.status(401).json({ ok: false, error: 'Credenciales inválidas.' });
        }

        if (!usuario.activo) {
            return res.status(403).json({ ok: false, error: 'El usuario se encuentra inactivo.' });
        }

        const token = jwt.sign(
            { id: usuario.id, email: usuario.email, rol: usuario.rol },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        return res.status(200).json({
            ok: true,
            mensaje: 'Inicio de sesión exitoso.',
            token,
            usuario: formatearUsuario(usuario),
        });
    } catch (error) {
        console.error('Error en login:', error);
        return res.status(500).json({ ok: false, error: 'Error al iniciar sesión.' });
    }
};

export const perfil = async (req, res) => {
    try {
        const usuario = await Usuario.findByPk(req.usuario.id, {
            attributes: { exclude: ['password'] },
            include: [
                { model: Paciente, as: 'paciente' },
                { model: Profesional, as: 'profesional' },
            ],
        });

        if (!usuario) {
            return res.status(404).json({ ok: false, error: 'Usuario no encontrado.' });
        }

        return res.status(200).json({ ok: true, usuario: formatearUsuario(usuario) });
    } catch (error) {
        console.error('Error en perfil:', error);
        return res.status(500).json({ ok: false, error: 'Error al obtener el perfil.' });
    }
};
