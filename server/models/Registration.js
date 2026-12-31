import mongoose from 'mongoose';
import { cleanTeamName, normalizeTeamName } from '../utils/validation.js';

const teammateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    year: { type: String, required: true },
    collegeName: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const registrationSchema = new mongoose.Schema(
  {
    teamId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
    },
    teamName: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 50,
      set: cleanTeamName,
    },
    teamNameNormalized: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    totalMembers: { type: Number, required: true, min: 1, max: 4 },
    teamLead: {
      name: { type: String, required: true, trim: true },
      rollNo: { type: String, required: true, trim: true, uppercase: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      phone: { type: String, required: true, trim: true },
      year: { type: String, required: true },
      collegeName: { type: String, required: true, trim: true },
    },
    teammates: [teammateSchema],
    amountPaid: { type: Number, required: true },
    transactionId: { type: String, required: true, unique: true, trim: true },
    screenshotUrl: { type: String, default: '' },
    screenshotContentType: { type: String, default: '' },
    screenshotData: { type: Buffer, select: false },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Verified', 'Rejected'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

registrationSchema.pre('validate', function syncNormalizedTeamName(next) {
  if (typeof this.teamName === 'string') {
    this.teamName = cleanTeamName(this.teamName);
    this.teamNameNormalized = normalizeTeamName(this.teamName);
  }
  next();
});

registrationSchema.index({ paymentStatus: 1, createdAt: -1 });
registrationSchema.index({ 'teamLead.rollNo': 1 });

const Registration = mongoose.model('Registration', registrationSchema);

export default Registration;
