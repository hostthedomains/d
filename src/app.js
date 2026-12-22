import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { swaggerSpec } from './config/swagger.js';
import { logger } from './utils/logger.js';
import { ok } from './utils/apiResponse.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import adminRoutes from './routes/admin.routes.js';
import gymRoutes from './routes/gym.routes.js';
import planRoutes from './routes/plan.routes.js';
import membershipRoutes from './routes/membership.routes.js';
import rfidRoutes from './routes/rfid.routes.js';
import userRoutes from './routes/user.routes.js';
import checkinRoutes from './routes/checkin.routes.js';
import { accessRouter, hardwareRouter } from './routes/hardware.routes.js';

export const app = express();

app.set('trust proxy', env.TRUST_PROXY);
app.use(helmet());
app.use(cors({ origin: env.corsOrigins }));
app.use('/api/v1/hardware/sync-logs', express.json({ limit: '256kb' }));
app.use(express.json({ limit: '32kb' }));
if (env.NODE_ENV !== 'test') {
  app.use(morgan('combined', { stream: { write: (line) => logger.info(line.trim()) } }));
}

app.get('/health', (_req, res) => ok(res, { status: 'ok' }));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/plans', planRoutes);
app.use('/api/v1/members', membershipRoutes);
app.use('/api/v1/rfid', rfidRoutes);
app.use('/api/v1/me', userRoutes);
app.use('/api/v1/checkins', checkinRoutes);
app.use('/api/v1/hardware', hardwareRouter);
app.use('/api/v1/access', accessRouter);
app.use('/api/v1', gymRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
