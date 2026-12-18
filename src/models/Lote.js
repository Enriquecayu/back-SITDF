import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Lote = sequelize.define(
    'Lote',
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        numero_lote: {
            type: DataTypes.STRING(60),
            allowNull: false,
            unique: true,
        },
        fecha_vencimiento: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },
        cantidad_disponible: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                min: { args: [0], msg: 'La cantidad disponible no puede ser negativa' },
            },
        },
        estado: {
            type: DataTypes.ENUM('DISPONIBLE', 'AGOTADO', 'VENCIDO'),
            allowNull: false,
            defaultValue: 'DISPONIBLE',
        },
        medicamento_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
    },
    {
        tableName: 'lotes',
        timestamps: true,
    }
);

export default Lote;
