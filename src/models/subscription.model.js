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

export async function repairSubscriptionIndexes() {
  try {
    const indexes = await Subscription.collection.indexes();
    const staleUniqueIndexes = indexes.filter((index) => {
      const keys = Object.keys(index.key || {});
      return index.unique && keys.length === 1 && (keys[0] === 'student' || keys[0] === 'teacher');
    });

    for (const index of staleUniqueIndexes) {
      await Subscription.collection.dropIndex(index.name);
      console.log(`[mongo] dropped stale subscription index ${index.name}`);
    }

    await Subscription.createIndexes();
  } catch (err) {
    if (err?.code === 26 || err?.codeName === 'NamespaceNotFound') {
      await Subscription.createIndexes();
      return;
    }
    console.error('[mongo] subscription index repair failed:', err.message);
  }
}
