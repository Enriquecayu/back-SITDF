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
        cantidad_retirada: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            validate: {
                min: { args: [0], msg: 'La cantidad retirada no puede ser negativa' },
            },
        },
        posologia: {
            type: DataTypes.STRING(255),
            allowNull: false,
            validate: {
                notEmpty: { msg: 'La posología es obligatoria' },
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
