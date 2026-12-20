import { Router } from 'express';
import { verificarToken, permitirRoles } from '../middlewares/auth.middleware.js';
import {
    dispensarReceta,
    listarDispensacionesPorReceta,
} from '../controllers/dispensacion.controller.js';

const router = Router();

router.post(
    '/',
    verificarToken,
    permitirRoles('FARMACEUTICO'),
    dispensarReceta
);

router.get(
    '/receta/:recetaId',
    verificarToken,
    permitirRoles('FARMACEUTICO', 'MEDICO'),
    listarDispensacionesPorReceta
);

export default router;
