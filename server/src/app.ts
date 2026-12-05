import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const httpServer = createServer(app);
app.use(express.json());
// The web app is served from the same origin; other origins must be listed in CORS_ORIGIN.
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') ?? false }));
app.use(helmet());
app.use(morgan('dev'));

app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date() });
});

// Routes
import authRoutes from './modules/auth/routes';
import resetRoutes from './modules/auth/reset';
import projectRoutes from './modules/projects/routes';
import taskRoutes from './modules/tasks/routes';
import timerRoutes from './modules/tasks/timerRoutes';
import clientRoutes from './modules/clients/routes';
import userRoutes from './modules/users/routes';
import invoiceRoutes from './modules/invoices/routes';
import quotationRoutes from './modules/quotations/routes';
import aiRoutes from './modules/ai/routes';
import portalRoutes from './modules/portal/routes';

app.use('/api/auth', authRoutes);
app.use('/api/auth', resetRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/tasks', timerRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/users', userRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/quotations', quotationRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/portal', portalRoutes);

export { httpServer };
