import mongoose from 'mongoose';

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
    teamName: { type: String, required: true, trim: true },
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
    screenshotUrl: { type: String, required: true },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Verified', 'Rejected'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

registrationSchema.index({ paymentStatus: 1, createdAt: -1 });
registrationSchema.index({ 'teamLead.rollNo': 1 });

const Registration = mongoose.model('Registration', registrationSchema);

export default Registration;
