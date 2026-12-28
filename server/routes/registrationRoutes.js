import express from 'express';
import rateLimit from 'express-rate-limit';
import Registration from '../models/Registration.js';
import { uploadScreenshot } from '../middleware/upload.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';
import { validateRegistrationPayload } from '../utils/validation.js';

const router = express.Router();

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many registration attempts from this IP. Please try again in 15 minutes.',
  },
});

const parseJsonField = (value, fallback) => {
  if (typeof value !== 'string') return value ?? fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

router.post('/register', registerLimiter, (req, res, next) => {
  uploadScreenshot(req, res, async (uploadErr) => {
    if (uploadErr) {
      return res.status(400).json({
        success: false,
        message:
          uploadErr.code === 'LIMIT_FILE_SIZE'
            ? 'Payment screenshot must be 2 MB or smaller.'
            : uploadErr.message || 'Invalid payment screenshot upload.',
      });
    }

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Payment screenshot is required (JPG, PNG, or WebP, max 2 MB).',
        });
      }

      const teamLead = parseJsonField(req.body.teamLead, null);
      const teammates = parseJsonField(req.body.teammates, []);

      const { isValid, errors, data } = validateRegistrationPayload({
        teamName: req.body.teamName,
        totalMembers: req.body.totalMembers,
        teamLead,
        teammates,
        transactionId: req.body.transactionId,
      });

      if (!isValid) {
        return res.status(400).json({
          success: false,
          message: errors[0],
          errors,
        });
      }

      // Check duplicate UTR before uploading to Cloudinary
      const existing = await Registration.findOne({ transactionId: data.transactionId })
        .select('_id')
        .lean();

      if (existing) {
        return res.status(409).json({
          success: false,
          message:
            'This Transaction ID (UTR) has already been registered. Please check your UTR or contact the organizers.',
        });
      }

      const configuredFee = Number(process.env.REGISTRATION_FEE);
      const amountPaid = Number.isFinite(configuredFee) && configuredFee > 0 ? configuredFee : 450;

      const uploadResult = await uploadBufferToCloudinary(req.file.buffer, {
        public_id: `utr_${data.transactionId}_${Date.now()}`,
      });

      const registration = await Registration.create({
        teamName: data.teamName,
        totalMembers: data.totalMembers,
        teamLead: data.teamLead,
        teammates: data.teammates,
        amountPaid,
        transactionId: data.transactionId,
        screenshotUrl: uploadResult.secure_url,
        paymentStatus: 'Pending',
      });

      return res.status(201).json({
        success: true,
        message: 'Registration submitted successfully! Your payment is under verification.',
        registration: {
          id: registration._id,
          teamName: registration.teamName,
          totalMembers: registration.totalMembers,
          teamLead: registration.teamLead,
          teammates: registration.teammates,
          amountPaid: registration.amountPaid,
          transactionId: registration.transactionId,
          paymentStatus: registration.paymentStatus,
          createdAt: registration.createdAt,
        },
      });
    } catch (err) {
      return next(err);
    }
  });
});

export default router;
