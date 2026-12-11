import mongoose from 'mongoose';

// One signature per voter per reel; the unique index makes a repeat insert
// fail with E11000, which is what keeps the endorse counter idempotent.
const appealSignatureSchema = new mongoose.Schema(
  {
    reelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EvidenceReel',
      required: true,
    },
    voterHash: { type: String, required: true, match: /^[0-9a-f]{64}$/ },
  },
  { timestamps: true }
);
appealSignatureSchema.index({ reelId: 1, voterHash: 1 }, { unique: true });

export const AppealSignature = mongoose.model(
  'AppealSignature',
  appealSignatureSchema
);
