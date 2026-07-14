import mongoose from 'mongoose';

const { Schema } = mongoose;

const educationSchema = new Schema(
  { degree: String, institute: String, year: String },
  { _id: false }
);

const certificationSchema = new Schema(
  { name: String, url: String, type: { type: String, enum: ['image', 'pdf', 'doc'], default: 'pdf' } },
  { _id: false }
);

const availabilitySlotSchema = new Schema(
  { day: { type: String, enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] }, start: String, end: String },
  { _id: false }
);

export const VERIFICATION_STAGES = [
  'documents',
  'interview',
  'intro_video',
  'gig_setup',
  'payout_details',
  'terms_agreement',
  'complete',
  'rejected',
];

const teacherProfileSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },

    profileImageUrl: { type: String, default: '' },
    bio: { type: String, default: '' },
    education: [educationSchema],
    higherEducationName: { type: String, default: '' },
    experienceYears: { type: Number, default: 0 },
    institutesTaught: [String],
    referral: { name: String, email: String },
    cvUrl: { type: String, default: '' },
    certifications: [certificationSchema],
    subjects: [String],
    examBoards: [String],
    agesTaught: [String],
    country: { type: String, default: 'Pakistan' },
    introVideoUrl: { type: String, default: '' },

    verification: {
      stage: { type: String, enum: VERIFICATION_STAGES, default: 'documents' },
      documentsSubmitted: { type: Boolean, default: false },
      adminNotes: { type: String, default: '' },
      interview: {
        scheduledAt: Date,
        meetingUrl: String,
      },
      rejectedReason: { type: String, default: '' },
      submittedAt: { type: Date, default: Date.now },
    },

    gig: {
      title: { type: String, default: '' },
      subject: { type: String, default: '' },
      shortDescription: { type: String, default: '' },
      longDescription: { type: String, default: '' },
      keywords: [String],
      images: [String],
      videos: [String],
      monthlyPrice: { type: Number, default: 0 },
      offersFreeTrial: { type: Boolean, default: true },
      lecturesPerMonth: { type: Number, default: 4 },
      availability: [availabilitySlotSchema],
      offDays: [String],
      packageInclusions: [String],
    },

    payout: {
      method: { type: String, enum: ['dummy_bank', 'stripe', 'paypal'], default: 'dummy_bank' },
      accountName: String,
      accountNumber: String,
      details: String,
    },

    agreedToTerms: { type: Boolean, default: false },

    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

teacherProfileSchema.index({ subjects: 1 });
teacherProfileSchema.index({ 'gig.monthlyPrice': 1 });
teacherProfileSchema.index({ 'verification.stage': 1 });

export const TeacherProfile = mongoose.model('TeacherProfile', teacherProfileSchema);
