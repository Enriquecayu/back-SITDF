import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { sequelize } from './src/models/index.js';
import authRoutes from './src/routes/auth.routes.js';
import medicamentoRoutes from './src/routes/medicamento.routes.js';
import loteRoutes from './src/routes/lote.routes.js';
import pacienteRoutes from './src/routes/paciente.routes.js';
import recetaRoutes from './src/routes/receta.routes.js';
import dispensacionRoutes from './src/routes/dispensacion.routes.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/medicamentos', medicamentoRoutes);
app.use('/api/lotes', loteRoutes);
app.use('/api/pacientes', pacienteRoutes);
app.use('/api/recetas', recetaRoutes);
app.use('/api/dispensaciones', dispensacionRoutes);

// 404 para rutas inexistentes (siempre al final, antes de arrancar)
app.use((req, res) => {
    res.status(404).json({ ok: false, error: 'Ruta no encontrada.' });
});

const startServer = async () => {
    try {
        await sequelize.authenticate();
        console.log('Conexión a PostgreSQL exitosa.');

        await sequelize.sync({ alter: true });
        console.log('Modelos sincronizados.');

        app.listen(PORT, () => {
            console.log(`Servidor corriendo en http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Error al iniciar el servidor:', error);
        process.exit(1);
    }
};

startServer();
