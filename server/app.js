import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import registrationRoutes from './routes/registrationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

dotenv.config();

const app = express();

// Render runs behind a reverse proxy; trust first proxy for accurate rate-limiting IPs
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com', 'https:'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'https:', 'data:'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https:'],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
        .split(',')
        .map((o) => o.trim().replace(/\/$/, ''))
        .filter(Boolean);
      const normalized = origin.replace(/\/$/, '');
      if (allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS.`));
    },
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-admin-key'],
    exposedHeaders: ['Content-Disposition'],
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Mega Project Expo 2.0 API',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'MEGA PROJECT EXPO 2.0 API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', registrationRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ success: false, message: 'API route not found.' });
});

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

app.use((err, _req, res, _next) => {
  console.error('Server Error:', err.message);

  if (err.code === 11000) {
    const isTeamName =
      (err.keyPattern && Object.prototype.hasOwnProperty.call(err.keyPattern, 'teamNameNormalized')) ||
      (err.keyValue && Object.prototype.hasOwnProperty.call(err.keyValue, 'teamNameNormalized'));
    if (isTeamName) {
      return res.status(409).json({
        success: false,
        field: 'teamName',
        message:
          'This team name is already registered. Please choose another name. If you already completed payment, do not pay again—go back to Step 1, change only the team name, and resubmit with the same screenshot and UTR.',
      });
    }
    return res.status(409).json({
      success: false,
      field: 'transactionId',
      message: 'This Transaction ID (UTR) is already registered.',
    });
  }

  if (err.name === 'ValidationError') {
    const firstError = Object.values(err.errors)[0]?.message || 'Validation failed.';
    return res.status(400).json({ success: false, message: firstError });
  }

  if (err.message && err.message.includes('not allowed by CORS')) {
    return res.status(403).json({ success: false, message: err.message });
  }

  return res.status(err.status || 500).json({
    success: false,
    message:
      process.env.NODE_ENV === 'production'
        ? 'An unexpected server error occurred. Please try again.'
        : err.message || 'Internal Server Error',
  });
});

export default app;
