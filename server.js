import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import {sequelize}  from './src/models/index.js';
import authRoutes from './src/routes/auth.routes.js';
import medicamentoRoutes from './src/routes/medicamento.routes.js';
import loteRoutes from './src/routes/lote.routes.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/medicamentos', medicamentoRoutes);
app.use('/api/lotes', loteRoutes);

const startServer = async () => {
    try {
        await sequelize.authenticate();
        console.log('Conexión a PostgreSQL exitosa.');

        await sequelize.sync({ alter: true });
        console.log('Modelos sincronizados (6 tablas listas).');

        app.listen(PORT, () => {
            console.log(`Servidor corriendo en http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Error al iniciar el servidor:', error);
        process.exit(1);
    }
};

startServer();
