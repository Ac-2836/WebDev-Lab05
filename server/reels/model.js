import mongoose from 'mongoose';

export const PLAYERS = ['himass', 'tanvuu'];
export const STAGES = ['group-stage', 'semi-final', 'grand-final'];
export const ZONES = ['SEA', 'EU', 'NA'];

const evidenceReelSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    videoUrl: { type: String, required: true },
    player: { type: String, required: true, enum: PLAYERS },
    stage: { type: String, required: true, enum: STAGES },
    zone: { type: String, required: true, enum: ZONES },
    fps: { type: Number, required: true, default: 60, min: 0 },
    verticalRecoilDeg: { type: Number, required: true },
    syncOffsetMs: { type: Number, default: 0 },
    // When the handcam clip was recorded (HW 2 ban timeline).
    recordedAt: { type: Date },
    endorsements: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);
evidenceReelSchema.index({ createdAt: -1, endorsements: -1 });

export const EvidenceReel = mongoose.model('EvidenceReel', evidenceReelSchema);
