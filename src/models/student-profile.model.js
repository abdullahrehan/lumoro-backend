import mongoose from 'mongoose';

const { Schema } = mongoose;

const studentProfileSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    avatarUrl: { type: String, default: '' },
    age: { type: Number },
    className: { type: String, default: '' },
    institute: { type: String, default: '' },
  },
  { timestamps: true }
);

export const StudentProfile = mongoose.model('StudentProfile', studentProfileSchema);
