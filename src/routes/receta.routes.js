import { Router } from 'express';
import {
    crearReceta,
    listarRecetas,
    obtenerRecetaPorId,
    listarMisRecetas,
    cambiarEstadoReceta,
} from '../controllers/receta.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.middleware.js';

const router = Router();

// Importante: /mias antes de /:id
router.get('/mias', verificarToken, permitirRoles('PACIENTE'), listarMisRecetas);

router.post('/', verificarToken, permitirRoles('MEDICO'), crearReceta);
router.get('/', verificarToken, permitirRoles('MEDICO', 'FARMACEUTICO'), listarRecetas);
router.get('/:id', verificarToken, permitirRoles('MEDICO', 'FARMACEUTICO'), obtenerRecetaPorId);
router.patch(
    '/:id/estado',
    verificarToken,
    permitirRoles('MEDICO', 'FARMACEUTICO'),
    cambiarEstadoReceta
);

export default router;
