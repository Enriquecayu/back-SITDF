import { Router } from 'express';
import {
    listarMedicamentos,
    obtenerMedicamentoPorId,
    crearMedicamento,
} from '../controllers/medicamento.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.middleware.js';

const router = Router();

// Cualquier usuario autenticado puede consultar el vademécum
router.get('/', verificarToken, listarMedicamentos);
router.get('/:id', verificarToken, obtenerMedicamentoPorId);

// Solo FARMACEUTICO puede dar de alta medicamentos en el vademécum
router.post('/', verificarToken, permitirRoles('FARMACEUTICO'), crearMedicamento);

export default router;
