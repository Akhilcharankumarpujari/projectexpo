import crypto from 'crypto';

const safeCompare = (a, b) => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

export const adminAuth = (req, res, next) => {
  const configuredSecret = process.env.ADMIN_SECRET;
  if (!configuredSecret) {
    return res.status(500).json({
      success: false,
      message: 'Admin authentication is not configured on the server.',
    });
  }

  const providedKey = req.headers['x-admin-key'];
  if (!providedKey || !safeCompare(providedKey, configuredSecret)) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: Invalid admin password.',
    });
  }

  return next();
};
