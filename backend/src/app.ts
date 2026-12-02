import path from 'path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import authRoutes from './routes/auth.routes';
import categoryRoutes from './routes/category.routes';
import companyRoutes from './routes/company.routes';
import notificationRoutes from './routes/notification.routes';
import reportRoutes from './routes/report.routes';
import slaRoutes from './routes/sla.routes';
import ticketRoutes from './routes/ticket.routes';
import userRoutes from './routes/user.routes';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

// Archivos adjuntos subidos
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// Healthcheck y verificación de conectividad con Supabase
app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      success: true,
      service: 'V&C Systems - Help Desk API',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      service: 'V&C Systems - Help Desk API',
      database: 'disconnected',
      message: error instanceof Error ? error.message : 'Error de conexión a Supabase',
    });
  }
});

// Rutas de la API REST
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/slas', slaRoutes);
app.use('/api/notifications', notificationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
