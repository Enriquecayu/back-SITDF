import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Profesional = sequelize.define(
    'Profesional',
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
        matricula: {
            type: DataTypes.STRING(30),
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
        especialidad: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
    },
    {
        tableName: 'profesionales',
        timestamps: true,
    }
);

export default Profesional;
