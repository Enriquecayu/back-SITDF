import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Paciente = sequelize.define(
    'Paciente',
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        usuario_id: {
            type: DataTypes.UUID,
            allowNull: false,
            unique: true,
        },
        dni: {
            type: DataTypes.STRING(20),
            allowNull: false,
            unique: true,
        },
        nombre: {
            type: DataTypes.STRING(100),
            allowNull: false,
            validate: {
                notEmpty: { msg: 'El nombre es obligatorio' },
            },
        },
        apellido: {
            type: DataTypes.STRING(100),
            allowNull: false,
            validate: {
                notEmpty: { msg: 'El apellido es obligatorio' },
            },
        },
        fecha_nacimiento: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },
        historia_clinica: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
        },
        obra_social: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
    },
    {
        tableName: 'pacientes',
        timestamps: true,
    }
);

export default Paciente;
