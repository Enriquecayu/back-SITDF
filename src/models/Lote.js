import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';
import { calcularEstadoLote, obtenerHoyLocalISO } from '../utils/loteEstado.js';

const aplicarEstadoAutomatico = (lote) => {
    const hoyISO = obtenerHoyLocalISO();
    const fechaRaw = lote.fecha_vencimiento ?? lote.dataValues?.fecha_vencimiento;
    const fecha =
        fechaRaw instanceof Date
            ? fechaRaw.toISOString().slice(0, 10)
            : fechaRaw;
    const cantidad = lote.cantidad_disponible ?? lote.dataValues?.cantidad_disponible;

    const nuevoEstado = calcularEstadoLote(
        { fecha_vencimiento: fecha, cantidad_disponible: cantidad },
        hoyISO
    );

    lote.estado = nuevoEstado;
    if (typeof lote.setDataValue === 'function') {
        lote.setDataValue('estado', nuevoEstado);
    }
    if (typeof lote.changed === 'function') {
        lote.changed('estado', true);
    }
};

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
        hooks: {
            beforeValidate: aplicarEstadoAutomatico,
            beforeUpdate: aplicarEstadoAutomatico,
            beforeSave: aplicarEstadoAutomatico,
            beforeBulkUpdate: (options) => {
                const attrs = options.attributes || {};
                const tieneFecha = Object.prototype.hasOwnProperty.call(attrs, 'fecha_vencimiento');
                const tieneCantidad = Object.prototype.hasOwnProperty.call(attrs, 'cantidad_disponible');

                if (tieneCantidad && Number(attrs.cantidad_disponible) <= 0 && !tieneFecha) {
                    attrs.estado = 'AGOTADO';
                    return;
                }

                if (tieneFecha || tieneCantidad) {
                    attrs.estado = calcularEstadoLote({
                        fecha_vencimiento: attrs.fecha_vencimiento,
                        cantidad_disponible: attrs.cantidad_disponible,
                    });
                }
            },
        },
    }
);

export default Lote;
