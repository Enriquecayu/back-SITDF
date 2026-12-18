import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const DetalleReceta = sequelize.define(
    'DetalleReceta',
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        cantidad_prescrita: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                min: { args: [1], msg: 'La cantidad prescrita debe ser al menos 1' },
            },
        },
        indicaciones: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        receta_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        medicamento_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
    },
    {
        tableName: 'detalle_recetas',
        timestamps: false,
    }
);

export default DetalleReceta;
