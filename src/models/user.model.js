import mongoose from 'mongoose';

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false },
    googleId: { type: String, index: true },
    avatarUrl: { type: String, default: '' },
    role: { type: String, enum: ['student', 'teacher', 'admin'], default: null },
    previousRole: { type: String, enum: ['student', 'teacher', null], default: null },
    isSuperAdmin: { type: Boolean, default: false },

    roleSelected: { type: Boolean, default: false },
    onboardingComplete: { type: Boolean, default: false },

    isHeld: { type: Boolean, default: false },
    heldReason: { type: String, default: '' },

    isEmailVerified: { type: Boolean, default: false },
    emailVerificationTokenHash: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },
    emailVerificationLastSentAt: { type: Date, select: false },

    googleCalendar: {
      connected: { type: Boolean, default: false },
      accessToken: { type: String, select: false },
      refreshToken: { type: String, select: false },
      scope: { type: String },
    },

    resetPasswordTokenHash: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    avatarUrl: this.avatarUrl,
    role: this.role,
    isSuperAdmin: this.isSuperAdmin,
    roleSelected: this.roleSelected,
    onboardingComplete: this.onboardingComplete,
    isHeld: this.isHeld,
    heldReason: this.heldReason,
    isEmailVerified: this.isEmailVerified,
    googleCalendarConnected: this.googleCalendar?.connected || false,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
