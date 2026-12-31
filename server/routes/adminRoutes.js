import express from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import Registration from '../models/Registration.js';
import { adminAuth } from '../middleware/adminAuth.js';
import { buildRegistrationsWorkbook } from '../utils/excelExport.js';
import { sendStatusUpdateEmails } from '../utils/email.js';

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
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [
      { teamId: regex },
      { teamName: regex },
      { 'teamLead.rollNo': regex },
      { 'teamLead.name': regex },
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

    const [registrations, stats] = await Promise.all([
      Registration.find(filter).sort({ createdAt: -1 }).lean(),
      computeStats(),
    ]);

    return res.json({
      success: true,
      registrations,
      stats,
    });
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
