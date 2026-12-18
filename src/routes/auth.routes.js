import { Router } from 'express';
import { register, login, perfil } from '../controllers/auth.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.middleware.js';

const router = Router();

// Solo un MEDICO autenticado puede dar de alta nuevos pacientes
router.post('/register', verificarToken, permitirRoles('MEDICO'), register);
router.post('/login', login);
router.get('/me', verificarToken, perfil);

export default router;
