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
        fecha_emision: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        estado: {
            type: DataTypes.ENUM('PENDIENTE', 'DISPENSADA', 'ANULADA'),
            allowNull: false,
            defaultValue: 'PENDIENTE',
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
