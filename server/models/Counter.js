import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false }
);

const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

/**
 * Atomically generates the next sequential, human-readable unique Team ID
 * (e.g., EXPO2-001, EXPO2-002, ..., EXPO2-1000).
 * Safe under concurrent Vercel serverless requests via MongoDB $inc atomicity.
 */
export async function getNextTeamId() {
  const doc = await Counter.findByIdAndUpdate(
    'teamId',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  ).lean();

  const padded = String(doc.seq).padStart(3, '0');
  return `EXPO2-${padded}`;
}

export default Counter;
