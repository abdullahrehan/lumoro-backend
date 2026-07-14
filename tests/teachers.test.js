import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/user.model.js';
import { TeacherProfile } from '../src/models/teacher-profile.model.js';
import bcrypt from 'bcryptjs';

async function createVerifiedTeacher(overrides = {}) {
  const passwordHash = await bcrypt.hash('Teacher@123', 10);
  const user = await User.create({
    name: 'Sarah Ahmed',
    email: 'sarah@example.com',
    passwordHash,
    role: 'teacher',
    roleSelected: true,
    onboardingComplete: true,
  });
  const profile = await TeacherProfile.create({
    user: user._id,
    subjects: ['Mathematics'],
    examBoards: ['GCSE'],
    verification: { stage: 'complete' },
    gig: { title: 'GCSE Maths', subject: 'Mathematics', monthlyPrice: 90, offersFreeTrial: true, lecturesPerMonth: 4 },
    ratingAvg: 4.9,
    ...overrides,
  });
  return { user, profile };
}

describe('Teachers', () => {
  test('lists only verified (complete) teachers', async () => {
    await createVerifiedTeacher();
    const passwordHash = await bcrypt.hash('Teacher@123', 10);
    const pendingUser = await User.create({
      name: 'Pending Teacher', email: 'pending@example.com', passwordHash, role: 'teacher', roleSelected: true,
    });
    await TeacherProfile.create({ user: pendingUser._id, verification: { stage: 'documents' } });

    const res = await request(app).get('/api/v1/teachers');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].subjects).toContain('Mathematics');
  });

  test('filters teachers by subject', async () => {
    await createVerifiedTeacher();
    const res = await request(app).get('/api/v1/teachers?subject=Physics');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });

  test('returns a single teacher profile with reviews', async () => {
    const { profile } = await createVerifiedTeacher();
    const res = await request(app).get(`/api/v1/teachers/${profile._id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.profile._id).toBe(profile._id.toString());
    expect(res.body.data.reviews).toEqual([]);
  });

  test('404s for a teacher that does not exist', async () => {
    const res = await request(app).get('/api/v1/teachers/507f1f77bcf86cd799439011');
    expect(res.status).toBe(404);
  });
});
