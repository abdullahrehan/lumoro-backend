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
    const staleUniqueIndexes = indexes.filter((index) => index.unique && index.name !== '_id_');

    for (const index of staleUniqueIndexes) {
      await Subscription.collection.dropIndex(index.name);
      console.log(`[mongo] dropped stale subscription unique index ${index.name}`);
    }

    await Subscription.createIndexes();
  } catch (err) {
    if (err?.code === 26 || err?.codeName === 'NamespaceNotFound') {
      await Subscription.createIndexes();
      return;
    }
    console.error('[mongo] subscription index repair failed:', err.message);
    throw err;
  }
}
