import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/user.model.js';
import { TeacherProfile } from '../models/teacher-profile.model.js';
import { StudentProfile } from '../models/student-profile.model.js';
import { Review } from '../models/review.model.js';
import { Session } from '../models/session.model.js';

// Static portrait photos from randomuser.me's public placeholder-photo API — free to use, no auth/attribution
// required, and made specifically for seeding demo/test user data like this.
const TEACHERS = [
  {
    name: 'Sarah Ahmed', email: 'sarah.ahmed@lumoro.dev', subjects: ['Mathematics'], examBoards: ['GCSE'],
    experienceYears: 7, country: 'Pakistan', title: 'GCSE Mathematics Specialist',
    shortDescription: 'Friendly, exam-focused GCSE Maths tutor with 7 years of experience.',
    monthlyPrice: 90, rating: 4.9, reviews: 12, photoUrl: 'https://randomuser.me/api/portraits/women/44.jpg',
  },
  {
    name: 'Bilal Khan', email: 'bilal.khan@lumoro.dev', subjects: ['Physics'], examBoards: ['A-Level'],
    experienceYears: 9, country: 'Pakistan', title: 'A-Level Physics Tutor',
    shortDescription: 'A-Level Physics expert helping students master mechanics and electromagnetism.',
    monthlyPrice: 120, rating: 4.8, reviews: 20, photoUrl: 'https://randomuser.me/api/portraits/men/32.jpg',
  },
  {
    name: 'Ayesha Malik', email: 'ayesha.malik@lumoro.dev', subjects: ['Biology'], examBoards: ['IGCSE'],
    experienceYears: 6, country: 'Pakistan', title: 'IGCSE Biology Teacher',
    shortDescription: 'Patient and engaging IGCSE Biology tutor focused on exam technique.',
    monthlyPrice: 100, rating: 4.9, reviews: 15, photoUrl: 'https://randomuser.me/api/portraits/women/68.jpg',
  },
  {
    name: 'Usman Tariq', email: 'usman.tariq@lumoro.dev', subjects: ['Chemistry'], examBoards: ['O-Level'],
    experienceYears: 8, country: 'Pakistan', title: 'O-Level Chemistry Tutor',
    shortDescription: 'O-Level Chemistry specialist with a passion for making concepts click.',
    monthlyPrice: 95, rating: 4.7, reviews: 9, photoUrl: 'https://randomuser.me/api/portraits/men/45.jpg',
  },
  {
    name: 'Hina Riaz', email: 'hina.riaz@lumoro.dev', subjects: ['English', 'Computer Science'], examBoards: ['GCSE', 'A-Level'],
    experienceYears: 5, country: 'Pakistan', title: 'English & Computer Science Tutor',
    shortDescription: 'Versatile tutor covering GCSE English and A-Level Computer Science.',
    monthlyPrice: 85, rating: 4.8, reviews: 11, photoUrl: 'https://randomuser.me/api/portraits/women/21.jpg',
  },
  {
    name: 'Fahad Iqbal', email: 'fahad.iqbal@lumoro.dev', subjects: ['Economics', 'Business'], examBoards: ['A-Level'],
    experienceYears: 10, country: 'Pakistan', title: 'A-Level Economics & Business Tutor',
    shortDescription: 'Ex-university lecturer specializing in A-Level Economics and Business Studies.',
    monthlyPrice: 130, rating: 5, reviews: 18, photoUrl: 'https://randomuser.me/api/portraits/men/67.jpg',
  },
];

async function upsertUser({ name, email, password, role, extra = {} }) {
  const passwordHash = await bcrypt.hash(password, 10);
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({ name, email, passwordHash, role, roleSelected: true, onboardingComplete: true, ...extra });
  }
  return user;
}

async function run() {
  await connectDatabase();
  console.log('[seed] connected, seeding data...');

  const admin = await upsertUser({ name: 'Lumoro Admin', email: 'admin@lumoro.dev', password: 'Admin@12345', role: 'admin' });
  console.log(`[seed] admin: ${admin.email} / Admin@12345`);

  const demoStudent = await upsertUser({ name: 'Imran Parent', email: 'student@lumoro.dev', password: 'Student@123', role: 'student' });
  await StudentProfile.findOneAndUpdate(
    { user: demoStudent._id },
    { $setOnInsert: { user: demoStudent._id, age: 15, className: 'Year 11', institute: 'Birmingham Grammar' } },
    { upsert: true }
  );
  console.log(`[seed] demo student: ${demoStudent.email} / Student@123`);

  for (const t of TEACHERS) {
    const user = await upsertUser({
      name: t.name,
      email: t.email,
      password: 'Teacher@123',
      role: 'teacher',
      extra: { avatarUrl: t.photoUrl },
    });

    await TeacherProfile.findOneAndUpdate(
      { user: user._id },
      {
        $setOnInsert: { user: user._id },
        $set: {
          profileImageUrl: t.photoUrl,
          bio: t.shortDescription,
          experienceYears: t.experienceYears,
          country: t.country,
          subjects: t.subjects,
          examBoards: t.examBoards,
          agesTaught: ['11-14', '15-16', '17-18'],
          introVideoUrl: '',
          'verification.stage': 'complete',
          gig: {
            title: t.title,
            subject: t.subjects[0],
            shortDescription: t.shortDescription,
            longDescription: `${t.shortDescription} Lessons are one-to-one, tailored to the student's exam board and pace.`,
            keywords: t.subjects,
            images: [t.photoUrl],
            videos: [],
            monthlyPrice: t.monthlyPrice,
            offersFreeTrial: true,
            lecturesPerMonth: 4,
            availability: [{ day: 'mon', start: '16:00', end: '19:00' }, { day: 'wed', start: '16:00', end: '19:00' }],
            offDays: [],
            packageInclusions: ['4 x 1-hour lessons per month', 'Homework review', 'Exam-board aligned materials'],
          },
          agreedToTerms: true,
          ratingAvg: t.rating,
          ratingCount: t.reviews,
        },
      },
      { upsert: true, new: true }
    );

    // Give the demo student a completed free-trial session + review with the first teacher for realistic data
    if (t === TEACHERS[0]) {
      const existingSession = await Session.findOne({ teacher: user._id, student: demoStudent._id });
      const session =
        existingSession ||
        (await Session.create({
          teacher: user._id,
          student: demoStudent._id,
          type: 'free_trial',
          status: 'completed',
          scheduledAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          reviewed: true,
        }));

      const existingReview = await Review.findOne({ session: session._id });
      if (!existingReview) {
        await Review.create({
          teacher: user._id,
          student: demoStudent._id,
          session: session._id,
          rating: 5,
          comment: 'Sarah explained quadratic equations so clearly — my daughter finally gets it!',
        });
      }
    }
  }

  console.log('[seed] done. Teacher password for all seeded teachers: Teacher@123');
  await disconnectDatabase();
  process.exit(0);
}

run().catch((err) => {
  console.error('[seed] failed:', err);
  process.exit(1);
});
