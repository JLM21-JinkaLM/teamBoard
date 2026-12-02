import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import authRoutes from './routes/auth.routes.js';
import boardRoutes from './routes/boards.routes.js';
import columnRoutes from './routes/columns.routes.js';
import taskRoutes from './routes/tasks.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1); // Render / most hosts sit behind one proxy
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigins,
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Socket-Id'],
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  if (!env.isTest) app.use(morgan(env.isProd ? 'combined' : 'dev'));

  app.get('/', (_req, res) => {
    res.json({ name: 'TeamBoard API', status: 'ok', docs: '/api/health' });
  });

  app.get('/api/health', (_req, res) => {
    const dbState = ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] ?? 'unknown';
    res.json({ status: 'ok', db: dbState, uptime: Math.round(process.uptime()) });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/boards', boardRoutes);
  app.use('/api/columns', columnRoutes);
  app.use('/api/tasks', taskRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
