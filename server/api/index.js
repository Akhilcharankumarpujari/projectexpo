import app from '../app.js';
import { connectDB } from '../config/db.js';

export default async function handler(req, res) {
  const path = (req.url || '').split('?')[0];
  const isHealthOrRoot = path === '/' || path === '/api/health';

  if (!isHealthOrRoot) {
    try {
      await connectDB();
    } catch (err) {
      console.error('Database connection failed:', err.message);
      return res.status(503).json({
        success: false,
        message: 'Service temporarily unavailable. Please try again shortly.',
      });
    }
  }

  return app(req, res);
}
