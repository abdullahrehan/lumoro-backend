import mongoose from 'mongoose';

const { Schema } = mongoose;

const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: [
        'session_requested', 'session_accepted', 'session_rejected', 'session_booked',
        'subscription_started', 'subscription_cancelled', 'review_received',
        'onboarding_message', 'onboarding_stage', 'onboarding_rejected', 'onboarding_approved',
        'chat_message', 'admin_broadcast', 'account_held',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, default: '' },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
