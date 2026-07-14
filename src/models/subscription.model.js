import mongoose from 'mongoose';

const { Schema } = mongoose;

const subscriptionSchema = new Schema(
  {
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    monthlyPrice: { type: Number, required: true },
    lecturesPerMonth: { type: Number, required: true },
    status: { type: String, enum: ['active', 'cancelled', 'refund_requested'], default: 'active' },
    startedAt: { type: Date, default: Date.now },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

subscriptionSchema.index({ teacher: 1, student: 1 });

export const Subscription = mongoose.model('Subscription', subscriptionSchema);
