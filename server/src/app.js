import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createOriginGuard } from './middleware/originGuard.js';
import { apiRouter } from './routes/index.js';

export const app = express();

if (env.trustProxy) app.set('trust proxy', env.trustProxyHops);
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'same-site' },
}));
app.use(cors({
  origin: env.corsOrigins,
  credentials: true,
}));
app.use(createOriginGuard(env.corsOrigins, { requireOrigin: env.nodeEnv === 'production' }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api', apiRouter);
app.use(notFoundHandler);
app.use(errorHandler);