import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Dispensacion = sequelize.define(
    'Dispensacion',
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        fecha_dispensacion: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        cantidad_entregada: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                min: { args: [1], msg: 'La cantidad entregada debe ser al menos 1' },
            },
        },
        dni_retira: {
            type: DataTypes.STRING(20),
            allowNull: false,
        },
        es_titular: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        receta_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        lote_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        farmaceutico_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
    },
    {
        tableName: 'dispensaciones',
        timestamps: true,
    }
);

export default Dispensacion;