import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Receta = sequelize.define(
    'Receta',
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        codigo_receta: {
            type: DataTypes.STRING(30),
            allowNull: false,
            unique: true,
            validate: {
                notEmpty: { msg: 'El código de receta es obligatorio' },
            },
        },
        fecha_emision: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        fecha_vencimiento: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },
        estado: {
            type: DataTypes.ENUM('EMITIDA', 'PARCIAL', 'DISPENSADA', 'VENCIDA', 'ANULADA'),
            allowNull: false,
            defaultValue: 'EMITIDA',
        },
        medico_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        paciente_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
    },
    {
        tableName: 'recetas',
        timestamps: true,
    }
);

export default Receta;
