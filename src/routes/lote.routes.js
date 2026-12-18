import { Router } from 'express';
import { listarLotes, crearLote } from '../controllers/lote.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', verificarToken, listarLotes);
router.post('/', verificarToken, permitirRoles('FARMACEUTICO'), crearLote);

export default router;
