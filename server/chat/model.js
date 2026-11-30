import mongoose from 'mongoose';

export const ROOMS = ['appeal-hub', 'hen-ho'];
export const TEXT_MAX = 500;

const messageSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, enum: ROOMS, index: true },
    senderUid: { type: String, required: true },
    senderName: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ['supporter', 'player', 'agent'],
      default: 'supporter',
    },
    text: { type: String, required: true, trim: true, maxlength: TEXT_MAX },
  },
  { timestamps: true }
);

export const Message = mongoose.model('Message', messageSchema);
