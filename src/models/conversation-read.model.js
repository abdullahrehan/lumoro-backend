import mongoose from 'mongoose';

const { Schema } = mongoose;

const conversationReadSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    lastReadAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

conversationReadSchema.index({ user: 1, conversation: 1 }, { unique: true });

export const ConversationRead = mongoose.model('ConversationRead', conversationReadSchema);
