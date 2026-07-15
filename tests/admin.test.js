import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/user.model.js';
import { Conversation } from '../src/models/conversation.model.js';
import { TeacherProfile } from '../src/models/teacher-profile.model.js';
import { signAuthToken } from '../src/services/token.service.js';

async function createUser(overrides = {}) {
  const user = await User.create({
    name: overrides.name || 'Test User',
    email: overrides.email,
    role: overrides.role ?? null,
    isSuperAdmin: overrides.isSuperAdmin ?? false,
    roleSelected: overrides.roleSelected ?? Boolean(overrides.role),
    onboardingComplete: overrides.onboardingComplete ?? Boolean(overrides.role),
  });
  const token = signAuthToken(user);
  return { user, cookie: `lumoro_token=${token}` };
}

describe('Admin — delete user & admin role management', () => {
  test('regular admin can delete a student account', async () => {
    const { cookie } = await createUser({ email: 'admin1@example.com', role: 'admin', isSuperAdmin: true });
    const { user: student } = await createUser({ email: 'student1@example.com', role: 'student' });

    const res = await request(app).delete(`/api/v1/admin/users/${student._id}`).set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(await User.findById(student._id)).toBeNull();
  });

  test('admin cannot delete their own account', async () => {
    const { user, cookie } = await createUser({ email: 'admin2@example.com', role: 'admin', isSuperAdmin: true });

    const res = await request(app).delete(`/api/v1/admin/users/${user._id}`).set('Cookie', cookie);
    expect(res.status).toBe(400);
  });

  test('the super admin account cannot be deleted', async () => {
    const { cookie } = await createUser({ email: 'admin3@example.com', role: 'admin', isSuperAdmin: true });
    const { user: superAdmin } = await createUser({ email: 'super1@example.com', role: 'admin', isSuperAdmin: true });

    const res = await request(app).delete(`/api/v1/admin/users/${superAdmin._id}`).set('Cookie', cookie);
    expect(res.status).toBe(403);
  });

  test('a non-super admin cannot delete another admin account', async () => {
    const { cookie } = await createUser({ email: 'admin4@example.com', role: 'admin', isSuperAdmin: false });
    const { user: otherAdmin } = await createUser({ email: 'admin5@example.com', role: 'admin', isSuperAdmin: false });

    const res = await request(app).delete(`/api/v1/admin/users/${otherAdmin._id}`).set('Cookie', cookie);
    expect(res.status).toBe(403);
    expect(await User.findById(otherAdmin._id)).not.toBeNull();
  });

  test('the super admin can delete another admin account', async () => {
    const { cookie } = await createUser({ email: 'super2@example.com', role: 'admin', isSuperAdmin: true });
    const { user: otherAdmin } = await createUser({ email: 'admin6@example.com', role: 'admin', isSuperAdmin: false });

    const res = await request(app).delete(`/api/v1/admin/users/${otherAdmin._id}`).set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(await User.findById(otherAdmin._id)).toBeNull();
  });

  test('only the super admin can promote a user to admin', async () => {
    const { cookie } = await createUser({ email: 'admin7@example.com', role: 'admin', isSuperAdmin: false });
    const { user: student } = await createUser({ email: 'student2@example.com', role: 'student' });

    const res = await request(app)
      .patch(`/api/v1/admin/users/${student._id}/admin-role`)
      .set('Cookie', cookie)
      .send({ makeAdmin: true });
    expect(res.status).toBe(403);
  });

  test('the super admin can promote a user to admin and later demote them back', async () => {
    const { cookie } = await createUser({ email: 'super3@example.com', role: 'admin', isSuperAdmin: true });
    const { user: student } = await createUser({ email: 'student3@example.com', role: 'student' });

    const promote = await request(app)
      .patch(`/api/v1/admin/users/${student._id}/admin-role`)
      .set('Cookie', cookie)
      .send({ makeAdmin: true });
    expect(promote.status).toBe(200);
    expect(promote.body.data.user.role).toBe('admin');

    const demote = await request(app)
      .patch(`/api/v1/admin/users/${student._id}/admin-role`)
      .set('Cookie', cookie)
      .send({ makeAdmin: false });
    expect(demote.status).toBe(200);
    expect(demote.body.data.user.role).toBe('student');
  });

  test("the super admin's own role cannot be changed", async () => {
    const { cookie } = await createUser({ email: 'super4@example.com', role: 'admin', isSuperAdmin: true });
    const { user: otherSuperAdmin } = await createUser({ email: 'super5@example.com', role: 'admin', isSuperAdmin: true });

    const res = await request(app)
      .patch(`/api/v1/admin/users/${otherSuperAdmin._id}/admin-role`)
      .set('Cookie', cookie)
      .send({ makeAdmin: false });
    expect(res.status).toBe(403);
  });
});

describe('Admin onboarding decisions', () => {
  test('admin can schedule a teacher interview with a meeting link', async () => {
    const { cookie } = await createUser({ email: 'admin-interview@example.com', role: 'admin' });
    const { user: teacher } = await createUser({
      email: 'teacher-interview@example.com',
      role: 'teacher',
      onboardingComplete: false,
    });
    const profile = await TeacherProfile.create({
      user: teacher._id,
      verification: { stage: 'documents', documentsSubmitted: true },
    });
    const scheduledAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const meetingUrl = 'https://meet.google.com/abc-defg-hij';

    const res = await request(app)
      .post(`/api/v1/admin/onboarding/${profile._id}/interview`)
      .set('Cookie', cookie)
      .send({ scheduledAt, meetingUrl });

    expect(res.status).toBe(200);
    expect(res.body.data.profile.verification.stage).toBe('interview');
    expect(res.body.data.profile.verification.interview.meetingUrl).toBe(meetingUrl);

    const updated = await TeacherProfile.findById(profile._id);
    expect(updated.verification.interview.meetingUrl).toBe(meetingUrl);
  });

  test('admin can mark a teacher interview complete', async () => {
    const { cookie } = await createUser({ email: 'admin-interview-complete@example.com', role: 'admin' });
    const { user: teacher } = await createUser({
      email: 'teacher-interview-complete@example.com',
      role: 'teacher',
      onboardingComplete: false,
    });
    const profile = await TeacherProfile.create({
      user: teacher._id,
      verification: {
        stage: 'interview',
        interview: {
          scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          meetingUrl: 'https://meet.google.com/abc-defg-hij',
        },
      },
    });

    const res = await request(app)
      .post(`/api/v1/admin/onboarding/${profile._id}/interview/complete`)
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.data.profile.verification.stage).toBe('intro_video');

    const updated = await TeacherProfile.findById(profile._id);
    expect(updated.verification.stage).toBe('intro_video');
  });

  test('admin can reject a teacher application', async () => {
    const { cookie } = await createUser({ email: 'admin-onboarding@example.com', role: 'admin' });
    const { user: teacher } = await createUser({
      email: 'teacher-reject@example.com',
      role: 'teacher',
      onboardingComplete: false,
    });
    const profile = await TeacherProfile.create({
      user: teacher._id,
      verification: { stage: 'documents', documentsSubmitted: true },
    });

    const res = await request(app)
      .post(`/api/v1/admin/onboarding/${profile._id}/reject`)
      .set('Cookie', cookie)
      .send({ reason: 'Documents could not be verified' });

    expect(res.status).toBe(200);
    expect(res.body.data.profile.verification.stage).toBe('rejected');

    const updated = await TeacherProfile.findById(profile._id);
    expect(updated.verification.rejectedReason).toBe('Documents could not be verified');
  });
});

describe('Admin user messaging', () => {
  test('admin can open a help center conversation with a user', async () => {
    const { cookie } = await createUser({ email: 'admin-message@example.com', role: 'admin' });
    const { user: student } = await createUser({ email: 'student-message@example.com', role: 'student' });

    const res = await request(app).post(`/api/v1/admin/users/${student._id}/conversation`).set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.data.conversationId).toEqual(expect.any(String));

    const conversation = await Conversation.findById(res.body.data.conversationId);
    expect(conversation.kind).toBe('help_center');
    expect(conversation.participants.map((id) => id.toString())).toContain(student._id.toString());
  });
});
