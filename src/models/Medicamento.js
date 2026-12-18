import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Medicamento = sequelize.define(
    'Medicamento',
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        codigo_vademecum: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
            validate: {
                notEmpty: { msg: 'El código de vademécum es obligatorio' },
            },
        },
        principio_activo: {
            type: DataTypes.STRING(120),
            allowNull: false,
        },
        nombre_comercial: {
            type: DataTypes.STRING(120),
            allowNull: false,
        },
        concentracion: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        forma_farmaceutica: {
            type: DataTypes.STRING(60),
            allowNull: false,
        },
        stock_minimo: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            validate: {
                min: { args: [0], msg: 'El stock mínimo no puede ser negativo' },
            },
        },
    },
    {
        tableName: 'medicamentos',
        timestamps: true,
    }
);

export default Medicamento;
