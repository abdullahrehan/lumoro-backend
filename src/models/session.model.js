import mongoose from 'mongoose';

const { Schema } = mongoose;

const sessionSchema = new Schema(
  {
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    subscription: { type: Schema.Types.ObjectId, ref: 'Subscription' },

    type: { type: String, enum: ['free_trial', 'paid'], required: true },
    status: {
      type: String,
      enum: ['requested', 'accepted', 'rejected', 'scheduled', 'completed', 'cancelled'],
      default: 'requested',
    },

    scheduledAt: { type: Date },
    durationMinutes: { type: Number, default: 30 },
    meetLink: { type: String, default: '' },
    studentMessage: { type: String, default: '' },
    reviewed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

sessionSchema.index({ teacher: 1, status: 1 });
sessionSchema.index({ student: 1, status: 1 });

export const Session = mongoose.model('Session', sessionSchema);
