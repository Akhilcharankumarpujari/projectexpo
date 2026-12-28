import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { configureCloudinary } from './config/cloudinary.js';
import registrationRoutes from './routes/registrationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Render runs behind a reverse proxy; trust first proxy for accurate rate-limiting IPs
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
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

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'MEGA PROJECT EXPO 2.0 API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', registrationRoutes);
app.use('/api/admin', adminRoutes);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'API route not found.' });
});

app.use((err, _req, res, _next) => {
  console.error('Server Error:', err.message);

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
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

const startServer = async () => {
  try {
    configureCloudinary();
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();
