import sequelize from '../config/database.js';
import Usuario from './Usuario.js';
import Paciente from './Paciente.js';
import Profesional from './Profesional.js';
import Medicamento from './Medicamento.js';
import Lote from './Lote.js';
import Receta from './Receta.js';
import DetalleReceta from './DetalleReceta.js';
import Dispensacion from './Dispensacion.js';

// Usuario 1:1 Paciente / Profesional
Usuario.hasOne(Paciente, { foreignKey: 'usuario_id', as: 'paciente', onDelete: 'CASCADE' });
Paciente.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });

Usuario.hasOne(Profesional, { foreignKey: 'usuario_id', as: 'profesional', onDelete: 'CASCADE' });
Profesional.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });

// Medicamento 1:N Lote
Medicamento.hasMany(Lote, { foreignKey: 'medicamento_id', as: 'lotes' });
Lote.belongsTo(Medicamento, { foreignKey: 'medicamento_id', as: 'medicamento' });

// Profesional (Médico) 1:N Receta
Profesional.hasMany(Receta, { foreignKey: 'medico_id', as: 'recetas_emitidas' });
Receta.belongsTo(Profesional, { foreignKey: 'medico_id', as: 'medico' });

// Paciente 1:N Receta
Paciente.hasMany(Receta, { foreignKey: 'paciente_id', as: 'recetas_recibidas' });
Receta.belongsTo(Paciente, { foreignKey: 'paciente_id', as: 'paciente' });

// Receta 1:N DetalleReceta
Receta.hasMany(DetalleReceta, { foreignKey: 'receta_id', as: 'detalles' });
DetalleReceta.belongsTo(Receta, { foreignKey: 'receta_id', as: 'receta' });

// Medicamento 1:N DetalleReceta
Medicamento.hasMany(DetalleReceta, { foreignKey: 'medicamento_id', as: 'detalles_receta' });
DetalleReceta.belongsTo(Medicamento, { foreignKey: 'medicamento_id', as: 'medicamento' });

// Receta 1:N Dispensacion
Receta.hasMany(Dispensacion, { foreignKey: 'receta_id', as: 'dispensaciones' });
Dispensacion.belongsTo(Receta, { foreignKey: 'receta_id', as: 'receta' });

// Lote 1:N Dispensacion
Lote.hasMany(Dispensacion, { foreignKey: 'lote_id', as: 'dispensaciones' });
Dispensacion.belongsTo(Lote, { foreignKey: 'lote_id', as: 'lote' });

// Profesional (Farmacéutico) 1:N Dispensacion
Profesional.hasMany(Dispensacion, { foreignKey: 'farmaceutico_id', as: 'dispensaciones_realizadas' });
Dispensacion.belongsTo(Profesional, { foreignKey: 'farmaceutico_id', as: 'farmaceutico' });

export {
    sequelize,
    Usuario,
    Paciente,
    Profesional,
    Medicamento,
    Lote,
    Receta,
    DetalleReceta,
    Dispensacion,
};