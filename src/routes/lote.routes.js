import { Router } from 'express';
import {
    listarLotes,
    crearLote,
    actualizarEstadoLote,
    obtenerAlertasInventario,
} from '../controllers/lote.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/alertas', verificarToken, permitirRoles('FARMACEUTICO'), obtenerAlertasInventario);
router.get('/', verificarToken, listarLotes);
router.post('/', verificarToken, permitirRoles('FARMACEUTICO'), crearLote);
router.patch('/:id/estado', verificarToken, permitirRoles('FARMACEUTICO'), actualizarEstadoLote);

export default router;
