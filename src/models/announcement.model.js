import mongoose from 'mongoose';

const { Schema } = mongoose;

const announcementSchema = new Schema(
  {
    kind: { type: String, enum: ['website', 'user'], required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    targetRole: { type: String, enum: ['all', 'student', 'teacher'], default: 'all' },
    active: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

announcementSchema.index({ kind: 1, createdAt: -1 });

export const Announcement = mongoose.model('Announcement', announcementSchema);
