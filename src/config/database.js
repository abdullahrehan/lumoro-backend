import mongoose from 'mongoose';
import { env } from './env.js';
import { repairSubscriptionIndexes } from '../models/subscription.model.js';

mongoose.set('strictQuery', true);

export async function connectDatabase() {
  mongoose.connection.on('error', (err) => {
    console.error('[mongo] connection error:', err.message);
  });

  await mongoose.connect(env.mongodbUri);
  await repairSubscriptionIndexes();
  console.log(`[mongo] connected -> ${mongoose.connection.name}`);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
