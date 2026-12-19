import { Router } from 'express';
import { buscarPacientes } from '../controllers/paciente.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.middleware.js';

const router = Router();

router.get(
    '/',
    verificarToken,
    permitirRoles('MEDICO', 'FARMACEUTICO'),
    buscarPacientes
);

export default router;
