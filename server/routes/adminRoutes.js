import express from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import Registration from '../models/Registration.js';
import { adminAuth } from '../middleware/adminAuth.js';
import { buildRegistrationsWorkbook } from '../utils/excelExport.js';
import { sendStatusUpdateEmails } from '../utils/email.js';
import {
  getMemberCode,
  getMemberDetails,
  verifyCheckinToken,
} from '../utils/checkinToken.js';

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please wait a few minutes and try again.',
  },
});

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildFilterQuery = ({ search, status }) => {
  const query = {};

  if (status && status !== 'All' && ['Pending', 'Verified', 'Rejected'].includes(status)) {
    query.paymentStatus = status;
  }

  if (search && typeof search === 'string' && search.trim()) {
    const trimmed = search.trim().slice(0, 64);
    const regex = new RegExp(escapeRegex(trimmed), 'i');
    query.$or = [
      { teamId: regex },
      { teamName: regex },
      { 'teamLead.rollNo': regex },
      { 'teamLead.name': regex },
      { 'teamLead.phone': regex },
      { 'teamLead.email': regex },
      { 'teammates.name': regex },
      { 'teammates.phone': regex },
      { 'teammates.email': regex },
      { 'checkIns.memberCode': regex },
      { transactionId: regex },
    ];
  }

  return query;
};

const computeStats = async () => {
  const [result] = await Registration.aggregate([
    {
      $group: {
        _id: null,
        totalTeams: { $sum: 1 },
        totalParticipants: { $sum: '$totalMembers' },
        pendingCount: {
          $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 1, 0] },
        },
        verifiedCount: {
          $sum: { $cond: [{ $eq: ['$paymentStatus', 'Verified'] }, 1, 0] },
        },
        rejectedCount: {
          $sum: { $cond: [{ $eq: ['$paymentStatus', 'Rejected'] }, 1, 0] },
        },
        totalAmountVerified: {
          $sum: { $cond: [{ $eq: ['$paymentStatus', 'Verified'] }, '$amountPaid', 0] },
        },
        totalCheckedInMembers: {
          $sum: { $size: { $ifNull: ['$checkIns', []] } },
        },
        checkedInTeams: {
          $sum: {
            $cond: [{ $gt: [{ $size: { $ifNull: ['$checkIns', []] } }, 0] }, 1, 0],
          },
        },
      },
    },
  ]);

  return (
    result || {
      totalTeams: 0,
      totalParticipants: 0,
      pendingCount: 0,
      verifiedCount: 0,
      rejectedCount: 0,
      totalAmountVerified: 0,
      totalCheckedInMembers: 0,
      checkedInTeams: 0,
    }
  );
};

router.get('/verify', authLimiter, adminAuth, async (_req, res, next) => {
  try {
    const stats = await computeStats();
    return res.json({ success: true, message: 'Authenticated.', stats });
  } catch (err) {
    return next(err);
  }
});

router.get('/registrations', adminAuth, async (req, res, next) => {
  try {
    const filter = buildFilterQuery({
      search: req.query.search,
      status: req.query.status,
    });
    const includeStats = req.query.includeStats !== '0';

    if (includeStats) {
      const [registrations, stats] = await Promise.all([
        Registration.find(filter).sort({ createdAt: -1 }).lean(),
        computeStats(),
      ]);
      return res.json({ success: true, registrations, stats });
    }

    const registrations = await Registration.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, registrations });
  } catch (err) {
    return next(err);
  }
});

router.get('/registrations/:id/screenshot', adminAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid registration ID.' });
    }

    const reg = await Registration.findById(id)
      .select('+screenshotData screenshotContentType screenshotUrl')
      .lean();

    if (!reg) {
      return res.status(404).json({ success: false, message: 'Registration not found.' });
    }

    if (reg.screenshotData) {
      const rawBuffer = Buffer.isBuffer(reg.screenshotData)
        ? reg.screenshotData
        : Buffer.from(reg.screenshotData.buffer || reg.screenshotData);
      const contentType = reg.screenshotContentType || 'image/jpeg';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.send(rawBuffer);
    }

    if (reg.screenshotUrl && /^https?:\/\//i.test(reg.screenshotUrl)) {
      return res.redirect(reg.screenshotUrl);
    }

    return res.status(404).json({ success: false, message: 'Payment screenshot not found.' });
  } catch (err) {
    return next(err);
  }
});

router.patch('/registrations/:id/status', adminAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { paymentStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid registration ID.' });
    }

    if (!['Pending', 'Verified', 'Rejected'].includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be Pending, Verified, or Rejected.',
      });
    }

    const existing = await Registration.findById(id).select('paymentStatus').lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Registration not found.' });
    }

    const updated = await Registration.findByIdAndUpdate(
      id,
      { paymentStatus },
      { new: true, runValidators: true }
    ).lean();

    const shouldNotify =
      existing.paymentStatus !== paymentStatus &&
      (paymentStatus === 'Verified' || paymentStatus === 'Rejected');

    let emailNotification = null;
    if (shouldNotify) {
      const emailPromise = sendStatusUpdateEmails(updated, paymentStatus).catch((emailErr) => {
        console.error('Unexpected status email dispatch error:', emailErr.message);
        return { skipped: false, sent: 0, failed: -1 };
      });
      if (process.env.VERCEL) {
        emailNotification = await emailPromise;
      }
    }

    const stats = await computeStats();

    return res.json({
      success: true,
      message: `Team marked as ${paymentStatus}.`,
      registration: updated,
      stats,
      emailNotification,
    });
  } catch (err) {
    return next(err);
  }
});

// Check in an individual member via QR scan, memberCode (e.g. EXPO2-001-2), or manual fallback
router.post('/checkin', adminAuth, async (req, res, next) => {
  try {
    const rawQr = typeof req.body?.qrData === 'string' ? req.body.qrData.trim() : '';
    const rawMemberCode = typeof req.body?.memberCode === 'string'
      ? req.body.memberCode.trim().toUpperCase()
      : '';
    const rawRegId = typeof req.body?.registrationId === 'string' ? req.body.registrationId.trim() : '';
    const rawMethod = req.body?.method === 'manual' ? 'manual' : 'qr';

    let registration = null;
    let memberIndex = null;
    let method = rawMethod;

    if (rawQr) {
      const parsed = verifyCheckinToken(rawQr);
      if (!parsed) {
        return res.status(400).json({
          success: false,
          outcome: 'invalid',
          message: 'Invalid or tampered QR pass. Use manual search below if needed.',
        });
      }
      registration = await Registration.findOne({ teamId: parsed.teamId }).lean();
      memberIndex = parsed.memberIndex;
      method = 'qr';
    } else if (rawMemberCode) {
      const match = rawMemberCode.match(/^(EXPO2-\d{3,})-([1-4])$/);
      if (!match) {
        return res.status(400).json({
          success: false,
          outcome: 'invalid',
          message: 'Invalid member code format. Expected e.g. EXPO2-001-1.',
        });
      }
      registration = await Registration.findOne({ teamId: match[1] }).lean();
      memberIndex = Number(match[2]) - 1;
      method = 'manual';
    } else if (rawRegId && Number.isInteger(req.body?.memberIndex)) {
      if (!mongoose.Types.ObjectId.isValid(rawRegId)) {
        return res.status(400).json({
          success: false,
          outcome: 'invalid',
          message: 'Invalid registration ID.',
        });
      }
      registration = await Registration.findById(rawRegId).lean();
      memberIndex = req.body.memberIndex;
      method = 'manual';
    } else {
      return res.status(400).json({
        success: false,
        outcome: 'invalid',
        message: 'Provide a scanned QR token, member code, or registration details.',
      });
    }

    if (!registration) {
      return res.status(404).json({
        success: false,
        outcome: 'invalid',
        message: 'Team not found for this pass.',
      });
    }

    const member = getMemberDetails(registration, memberIndex);
    if (!member) {
      return res.status(404).json({
        success: false,
        outcome: 'invalid',
        message: `Member #${Number(memberIndex) + 1} does not exist in team ${registration.teamName}.`,
      });
    }

    if (registration.paymentStatus !== 'Verified') {
      return res.status(403).json({
        success: false,
        outcome: 'unverified',
        message: `Payment not verified (${registration.paymentStatus}). Check-in blocked.`,
        teamId: registration.teamId,
        teamName: registration.teamName,
        paymentStatus: registration.paymentStatus,
        member,
      });
    }

    const memberCode = getMemberCode(registration.teamId, memberIndex);
    const now = new Date();

    // Atomic conditional push guarantees zero duplicate check-ins under concurrent scans
    const updated = await Registration.findOneAndUpdate(
      { _id: registration._id, 'checkIns.memberIndex': { $ne: memberIndex } },
      {
        $push: {
          checkIns: {
            memberIndex,
            memberCode,
            checkedInAt: now,
            method,
          },
        },
      },
      { new: true }
    ).lean();

    const stats = await computeStats();

    if (!updated) {
      const existingCheckIn = (registration.checkIns || []).find(
        (c) => c.memberIndex === memberIndex
      );
      return res.status(200).json({
        success: true,
        outcome: 'already_checked_in',
        message: `${member.name} is already checked in.`,
        registrationId: registration._id,
        teamId: registration.teamId,
        teamName: registration.teamName,
        totalMembers: registration.totalMembers,
        member,
        checkedInAt: existingCheckIn?.checkedInAt || null,
        method: existingCheckIn?.method || 'qr',
        checkedInCount: (registration.checkIns || []).length,
        registration,
        stats,
      });
    }

    const savedRecord = (updated.checkIns || []).find((c) => c.memberIndex === memberIndex);

    return res.status(200).json({
      success: true,
      outcome: 'checked_in',
      message: `${member.name} checked in successfully!`,
      registrationId: updated._id,
      teamId: updated.teamId,
      teamName: updated.teamName,
      totalMembers: updated.totalMembers,
      member,
      checkedInAt: savedRecord?.checkedInAt || now,
      method,
      checkedInCount: (updated.checkIns || []).length,
      registration: updated,
      stats,
    });
  } catch (err) {
    return next(err);
  }
});

// One-tap fallback: check in every remaining member of a verified team
router.post('/checkin/team', adminAuth, async (req, res, next) => {
  try {
    const registrationId = typeof req.body?.registrationId === 'string'
      ? req.body.registrationId.trim()
      : '';
    if (!mongoose.Types.ObjectId.isValid(registrationId)) {
      return res.status(400).json({ success: false, message: 'Invalid registration ID.' });
    }

    const registration = await Registration.findById(registrationId).lean();
    if (!registration) {
      return res.status(404).json({ success: false, message: 'Team not found.' });
    }
    if (registration.paymentStatus !== 'Verified') {
      return res.status(403).json({
        success: false,
        message: `Cannot check in team while payment status is ${registration.paymentStatus}.`,
      });
    }

    const existingIndices = new Set((registration.checkIns || []).map((c) => c.memberIndex));
    const now = new Date();
    const toAdd = [];
    for (let i = 0; i < registration.totalMembers; i += 1) {
      if (!existingIndices.has(i)) {
        toAdd.push({
          memberIndex: i,
          memberCode: getMemberCode(registration.teamId, i),
          checkedInAt: now,
          method: 'manual',
        });
      }
    }

    let updated = registration;
    if (toAdd.length > 0) {
      updated = await Registration.findByIdAndUpdate(
        registration._id,
        { $push: { checkIns: { $each: toAdd } } },
        { new: true }
      ).lean();
    }

    const stats = await computeStats();
    return res.json({
      success: true,
      addedCount: toAdd.length,
      message:
        toAdd.length > 0
          ? `Checked in ${toAdd.length} remaining member${toAdd.length === 1 ? '' : 's'} for ${registration.teamName}.`
          : `All members of ${registration.teamName} are already checked in.`,
      registration: updated,
      stats,
    });
  } catch (err) {
    return next(err);
  }
});

// Undo a member check-in (e.g. accidental scan)
router.post('/checkin/undo', adminAuth, async (req, res, next) => {
  try {
    const registrationId = typeof req.body?.registrationId === 'string'
      ? req.body.registrationId.trim()
      : '';
    const { memberIndex } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(registrationId) || !Number.isInteger(memberIndex)) {
      return res.status(400).json({ success: false, message: 'Invalid check-in undo request.' });
    }

    const updated = await Registration.findByIdAndUpdate(
      registrationId,
      { $pull: { checkIns: { memberIndex } } },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Team not found.' });
    }

    const stats = await computeStats();
    return res.json({
      success: true,
      message: 'Check-in undone.',
      registration: updated,
      stats,
    });
  } catch (err) {
    return next(err);
  }
});

// Resend Payment Verified email with fresh per-member QR passes
router.post('/registrations/:id/resend-pass', adminAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid registration ID.' });
    }

    const registration = await Registration.findById(id).lean();
    if (!registration) {
      return res.status(404).json({ success: false, message: 'Registration not found.' });
    }
    if (registration.paymentStatus !== 'Verified') {
      return res.status(400).json({
        success: false,
        message: 'Passes can only be resent for Verified teams.',
      });
    }

    const emailNotification = await sendStatusUpdateEmails(registration, 'Verified');
    return res.json({
      success: true,
      message: `Entry pass email resent (sent: ${emailNotification?.sent ?? 0}, failed: ${emailNotification?.failed ?? 0}).`,
      emailNotification,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/export', adminAuth, async (req, res, next) => {
  try {
    const filter = buildFilterQuery({
      search: req.query.search,
      status: req.query.status,
    });

    const registrations = await Registration.find(filter).sort({ createdAt: -1 }).lean();
    const workbook = await buildRegistrationsWorkbook(registrations);

    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `mega-project-expo-2-registrations-${dateStamp}.xlsx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    return res.end();
  } catch (err) {
    return next(err);
  }
});

export default router;
