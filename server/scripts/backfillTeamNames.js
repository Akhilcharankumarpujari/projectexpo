import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Registration from '../models/Registration.js';
import { cleanTeamName, normalizeTeamName } from '../utils/validation.js';

dotenv.config();

const run = async () => {
  await connectDB();

  const docs = await Registration.collection
    .find({}, { projection: { _id: 1, teamName: 1, teamNameNormalized: 1 } })
    .toArray();

  const seen = new Map();
  const duplicates = [];
  let updated = 0;

  for (const doc of docs) {
    const cleaned = cleanTeamName(doc.teamName);
    const normalized = normalizeTeamName(doc.teamName);

    if (seen.has(normalized)) {
      duplicates.push({
        normalized,
        existingId: String(seen.get(normalized)),
        duplicateId: String(doc._id),
        teamName: doc.teamName,
      });
      continue;
    }

    seen.set(normalized, doc._id);

    if (doc.teamName !== cleaned || doc.teamNameNormalized !== normalized) {
      await Registration.collection.updateOne(
        { _id: doc._id },
        { $set: { teamName: cleaned, teamNameNormalized: normalized } }
      );
      updated += 1;
    }
  }

  console.log(`Checked ${docs.length} registration(s); backfilled ${updated}.`);

  if (duplicates.length > 0) {
    console.error('Duplicate normalized team names found — resolve before creating unique index:');
    console.table(duplicates);
    await mongoose.disconnect();
    process.exit(1);
  }

  await Registration.syncIndexes();
  console.log('Unique index on teamNameNormalized synced cleanly.');
  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error('Backfill failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
