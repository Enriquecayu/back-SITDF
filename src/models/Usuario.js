import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Usuario = sequelize.define(
    'Usuario',
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        email: {
            type: DataTypes.STRING(120),
            allowNull: false,
            unique: true,
            validate: {
                isEmail: { msg: 'Debe ingresar un correo electrónico válido' },
            },
        },
        password: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        rol: {
            type: DataTypes.ENUM('MEDICO', 'FARMACEUTICO', 'PACIENTE'),
            allowNull: false,
            defaultValue: 'PACIENTE',
        },
        activo: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
    },
    {
        tableName: 'usuarios',
        timestamps: true,
    }
);

export default Usuario;
