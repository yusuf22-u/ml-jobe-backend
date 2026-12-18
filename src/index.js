import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import pool from './config/db.js';
import { authenticate } from './middleware/auth.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFound, errorHandler } from './middleware/errors.js';
import { dashboard } from './controllers/reportController.js';

import authRoutes from './routes/authRoutes.js';
import employeeRoutes from './routes/employeeRoutes.js';
import departmentRoutes from './routes/departmentRoutes.js';
import shiftRoutes from './routes/shiftRoutes.js';
import rosterRoutes from './routes/rosterRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import leaveRoutes from './routes/leaveRoutes.js';
import swapRoutes from './routes/swapRoutes.js';
import reportRoutes from './routes/reportRoutes.js';

const isProd = process.env.NODE_ENV === 'production';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Refuse to start with a missing or placeholder secret
const secret = process.env.JWT_SECRET || '';
if (secret.length < 32 || secret.startsWith('change-this')) {
  console.error('JWT_SECRET must be a random string of at least 32 characters. See the deployment notes.');
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    // The plant intranet may run over plain HTTP, and this directive would break every asset there
    directives: { upgradeInsecureRequests: null },
  },
}));
const allowed = (process.env.CLIENT_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({
  origin: isProd ? allowed : 'http://localhost:5173',
  exposedHeaders: ['Content-Disposition'], // lets the CSV download read its filename
}));
app.use(express.json({ limit: '100kb' }));
app.use('/api', apiLimiter);

app.get('/api/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/shifts', shiftRoutes);
app.use('/api/roster', rosterRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/leave', leaveRoutes);
app.use('/api/swaps', swapRoutes);
app.use('/api/reports', reportRoutes);
app.get('/api/dashboard', authenticate, dashboard);
app.use('/api', notFound);

// In production the server also serves the built React app
if (isProd) {
  const dist = path.resolve(__dirname, '../../client/dist');
  app.use(express.static(dist));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(dist, 'index.html'));
  });
}

app.use(errorHandler);

process.on('unhandledRejection', (reason) => console.error('Unhandled rejection:', reason));

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => console.log(`SDMS server running on port ${PORT}${isProd ? ' (production)' : ''}`));

function shutdown() {
  server.close(() => pool.end().finally(() => process.exit(0)));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);