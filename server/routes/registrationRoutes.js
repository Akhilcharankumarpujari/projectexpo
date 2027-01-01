import express from 'express';
import rateLimit from 'express-rate-limit';
import Registration from '../models/Registration.js';
import { getNextTeamId } from '../models/Counter.js';
import { uploadScreenshot } from '../middleware/upload.js';
import {
  DUPLICATE_TEAM_NAME_MESSAGE,
  validateRegistrationPayload,
  validateTeamName,
} from '../utils/validation.js';
import { sendRegistrationEmails } from '../utils/email.js';
import {
  createJoinToken,
  createTeamIdToken,
  verifyJoinToken,
  verifyTeamIdToken,
} from '../utils/joinToken.js';
import {
  createCheckinToken,
  generatePassPngBuffer,
  getMemberDetails,
  verifyPassPageToken,
} from '../utils/checkinToken.js';

const router = express.Router();

const checkTeamNameLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    available: false,
    valid: false,
    message: 'Too many team name checks. Please pause a moment and try again.',
  },
});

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

const joinVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many verification attempts. Please wait a few minutes and try again.',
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

const isDuplicateField = (err, fieldName) => {
  if (err?.code !== 11000) return false;
  if (err.keyPattern && Object.prototype.hasOwnProperty.call(err.keyPattern, fieldName)) {
    return true;
  }
  if (err.keyValue && Object.prototype.hasOwnProperty.call(err.keyValue, fieldName)) {
    return true;
  }
  return false;
};

// Live availability check (registered before any parameterized /register/:id routes)
router.get('/register/check-team-name', checkTeamNameLimiter, async (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');

  try {
    const check = validateTeamName(req.query.name);
    if (!check.isValid) {
      return res.status(200).json({
        available: false,
        valid: false,
        message: check.message,
      });
    }

    const exists = await Registration.exists({ teamNameNormalized: check.teamNameNormalized });
    if (exists) {
      return res.status(200).json({
        available: false,
        valid: true,
        normalizedName: check.teamNameNormalized,
        message: 'This team name is already taken. Please choose another name.',
      });
    }

    return res.status(200).json({
      available: true,
      valid: true,
      normalizedName: check.teamNameNormalized,
      message: 'Team name is available',
    });
  } catch (err) {
    return next(err);
  }
});

// Reserve a unique Team ID when a team advances to the payment step (Step 2)
router.post('/register/reserve-team-id', checkTeamNameLimiter, async (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const teamId = await getNextTeamId();
    const teamIdToken = createTeamIdToken(teamId);
    return res.json({ success: true, teamId, teamIdToken });
  } catch (err) {
    return next(err);
  }
});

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

      // Check duplicate team name (case-insensitive, collapsed spaces)
      const existingTeamName = await Registration.exists({
        teamNameNormalized: data.teamNameNormalized,
      });

      if (existingTeamName) {
        return res.status(409).json({
          success: false,
          field: 'teamName',
          message: DUPLICATE_TEAM_NAME_MESSAGE,
        });
      }

      // Check duplicate UTR
      const existingUtr = await Registration.findOne({ transactionId: data.transactionId })
        .select('_id')
        .lean();

      if (existingUtr) {
        return res.status(409).json({
          success: false,
          field: 'transactionId',
          message:
            'This Transaction ID (UTR) has already been registered. Please check your UTR or contact the organizers.',
        });
      }

      const configuredFee = Number(process.env.REGISTRATION_FEE);
      const amountPaid = Number.isFinite(configuredFee) && configuredFee > 0 ? configuredFee : 450;

      // Reuse reserved Team ID only if its HMAC token is valid and unused
      let teamId = verifyTeamIdToken(req.body.teamIdToken);
      if (teamId) {
        const alreadyTaken = await Registration.exists({ teamId });
        if (alreadyTaken) teamId = null;
      }
      if (!teamId) {
        teamId = await getNextTeamId();
      }

      const registration = await Registration.create({
        teamId,
        teamName: data.teamName,
        teamNameNormalized: data.teamNameNormalized,
        totalMembers: data.totalMembers,
        teamLead: data.teamLead,
        teammates: data.teammates,
        amountPaid,
        transactionId: data.transactionId,
        screenshotContentType: req.file.mimetype === 'image/jpg' ? 'image/jpeg' : req.file.mimetype,
        screenshotData: req.file.buffer,
        paymentStatus: 'Pending',
      });

      // Confirmation emails to all team members (never fails registration).
      // On Vercel serverless, await dispatch so the function doesn't freeze mid-request.
      const emailPromise = sendRegistrationEmails(registration).catch((emailErr) => {
        console.error('Unexpected email dispatch error:', emailErr.message);
      });
      if (process.env.VERCEL) {
        await emailPromise;
      }

      const joinToken = createJoinToken(registration._id);

      return res.status(201).json({
        success: true,
        message: 'Registration submitted successfully! Your payment is under verification.',
        joinToken,
        registration: {
          id: registration._id,
          teamId: registration.teamId,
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
      if (err?.code === 11000) {
        if (isDuplicateField(err, 'teamNameNormalized')) {
          return res.status(409).json({
            success: false,
            field: 'teamName',
            message: DUPLICATE_TEAM_NAME_MESSAGE,
          });
        }

        if (isDuplicateField(err, 'transactionId')) {
          return res.status(409).json({
            success: false,
            field: 'transactionId',
            message:
              'This Transaction ID (UTR) has already been registered. Please check your UTR or contact the organizers.',
          });
        }
      }

      return next(err);
    }
  });
});

// Verify registration before revealing the official WhatsApp group invite link
router.post('/join/verify', joinVerifyLimiter, async (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');

  try {
    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const whatsappUrl = (process.env.WHATSAPP_GROUP_URL || '').trim();
    let registration = null;
    let issuedToken = rawToken || null;

    if (rawToken) {
      const payload = verifyJoinToken(rawToken);
      if (!payload) {
        return res.status(403).json({
          success: false,
          message: 'Your join link has expired or is invalid. Verify using your Team Name and UTR below.',
        });
      }
      registration = await Registration.findById(payload.id)
        .select('teamId teamName totalMembers paymentStatus')
        .lean();
    } else {
      const nameCheck = validateTeamName(req.body?.teamName);
      const utr = typeof req.body?.transactionId === 'string'
        ? req.body.transactionId.replace(/\D/g, '')
        : '';

      if (!nameCheck.isValid) {
        return res.status(400).json({ success: false, message: nameCheck.message });
      }
      if (!/^\d{12}$/.test(utr)) {
        return res.status(400).json({
          success: false,
          message: 'Enter the exact 12-digit numeric Transaction ID (UTR).',
        });
      }

      registration = await Registration.findOne({
        teamNameNormalized: nameCheck.teamNameNormalized,
        transactionId: utr,
      })
        .select('teamId teamName totalMembers paymentStatus')
        .lean();

      if (registration) {
        issuedToken = createJoinToken(registration._id);
      }
    }

    if (!registration) {
      return res.status(403).json({
        success: false,
        message: 'No matching registration found. Please register your team first or double-check your Team Name and UTR.',
      });
    }

    return res.json({
      success: true,
      joinToken: issuedToken,
      teamId: registration.teamId || '',
      teamName: registration.teamName,
      totalMembers: registration.totalMembers,
      paymentStatus: registration.paymentStatus,
      whatsappUrl,
    });
  } catch (err) {
    return next(err);
  }
});

// Public PNG endpoint for Verified member QR passes (token-signed, Gmail-safe)
router.get('/pass/:token.png', async (req, res, next) => {
  try {
    const payload = verifyPassPageToken(req.params.token);
    if (!payload) {
      return res.status(403).send('Invalid or expired pass token.');
    }

    const registration = await Registration.findById(payload.id)
      .select('teamId paymentStatus totalMembers')
      .lean();

    if (!registration || registration.paymentStatus !== 'Verified' || !registration.teamId) {
      return res.status(403).send('Pass not active.');
    }
    if (payload.memberIndex >= registration.totalMembers) {
      return res.status(404).send('Member pass not found.');
    }

    const checkinToken = createCheckinToken(registration.teamId, payload.memberIndex);
    const pngBuffer = await generatePassPngBuffer(checkinToken);
    if (!pngBuffer) {
      return res.status(500).send('Unable to generate QR image.');
    }

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(pngBuffer);
  } catch (err) {
    return next(err);
  }
});

// Token-only digital pass verification endpoint (no Team Name + UTR lookup by design)
router.post('/pass/verify', joinVerifyLimiter, async (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const payload = verifyPassPageToken(rawToken);
    if (!payload) {
      return res.status(403).json({
        success: false,
        message: 'This entry pass link is invalid or expired. Please open the link from your Payment Verified email.',
      });
    }

    const registration = await Registration.findById(payload.id)
      .select('teamId teamName totalMembers paymentStatus teamLead teammates checkIns')
      .lean();

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration record not found.',
      });
    }

    if (registration.paymentStatus !== 'Verified') {
      return res.status(403).json({
        success: false,
        status: registration.paymentStatus,
        message: 'Entry QR passes are released only after payment verification is complete.',
      });
    }

    const member = getMemberDetails(registration, payload.memberIndex);
    if (!member || !registration.teamId) {
      return res.status(404).json({
        success: false,
        message: 'Member pass not found.',
      });
    }

    const checkinToken = createCheckinToken(registration.teamId, payload.memberIndex);
    const checkInRecord = (registration.checkIns || []).find(
      (c) => c.memberIndex === payload.memberIndex
    );

    return res.json({
      success: true,
      pass: {
        teamId: registration.teamId,
        teamName: registration.teamName,
        totalMembers: registration.totalMembers,
        memberIndex: member.memberIndex,
        memberCode: member.memberCode,
        name: member.name,
        role: member.role,
        collegeName: member.collegeName,
        rollNo: member.rollNo,
        year: member.year,
        checkinToken,
        checkedIn: Boolean(checkInRecord),
        checkedInAt: checkInRecord?.checkedInAt || null,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
