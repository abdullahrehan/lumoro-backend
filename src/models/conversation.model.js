import mongoose from 'mongoose';

const { Schema } = mongoose;

const conversationSchema = new Schema(
  {
    kind: { type: String, enum: ['help_center', 'teacher_student', 'onboarding'], required: true },
    participants: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
    teacher: { type: Schema.Types.ObjectId, ref: 'User' },
    student: { type: Schema.Types.ObjectId, ref: 'User' },
    lastMessageAt: { type: Date, default: Date.now },
    lastMessagePreview: { type: String, default: '' },
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1, kind: 1 });

export const Conversation = mongoose.model('Conversation', conversationSchema);
