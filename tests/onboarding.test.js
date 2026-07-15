import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/user.model.js';
import { TeacherProfile } from '../src/models/teacher-profile.model.js';

async function registerTeacher(agent) {
  await agent.post('/api/v1/auth/register').send({ name: 'New Teacher', email: 'newteacher@example.com', password: 'Password123' });
  await User.updateOne({ email: 'newteacher@example.com' }, { isEmailVerified: true });
  await agent.post('/api/v1/auth/login').send({ email: 'newteacher@example.com', password: 'Password123' });
  await agent.post('/api/v1/auth/select-role').send({ role: 'teacher' });
}

const documentsPayload = {
  bio: 'Experienced maths tutor.',
  higherEducationName: 'Example University',
  experienceYears: 5,
  country: 'Pakistan',
  subjects: ['Mathematics'],
  examBoards: ['GCSE'],
  agesTaught: ['15-16'],
};

describe('Teacher onboarding documents', () => {
  test('missing uploaded files return a file-specific 404', async () => {
    const res = await request(app).get('/uploads/missing.pdf');
    expect(res.status).toBe(404);
    expect(res.text).toContain('Uploaded file not found');
  });

  test('submitting documents marks them as submitted and locks the stage', async () => {
    const agent = request.agent(app);
    await registerTeacher(agent);

    const res = await agent.put('/api/v1/onboarding/teacher/documents').send(documentsPayload);
    expect(res.status).toBe(200);
    expect(res.body.data.profile.verification.documentsSubmitted).toBe(true);
    expect(res.body.data.profile.verification.stage).toBe('documents');
  });

  test('rejects a second submission while still awaiting review', async () => {
    const agent = request.agent(app);
    await registerTeacher(agent);

    const first = await agent.put('/api/v1/onboarding/teacher/documents').send(documentsPayload);
    expect(first.status).toBe(200);

    const second = await agent.put('/api/v1/onboarding/teacher/documents').send(documentsPayload);
    expect(second.status).toBe(409);
  });

  test('blocks re-uploading a CV once documents are submitted', async () => {
    const agent = request.agent(app);
    await registerTeacher(agent);
    await agent.put('/api/v1/onboarding/teacher/documents').send(documentsPayload);

    const res = await agent
      .post('/api/v1/onboarding/teacher/upload/cv')
      .attach('file', Buffer.from('%PDF-1.4'), { filename: 'cv.pdf', contentType: 'application/pdf' });
    expect(res.status).toBe(409);
  });

  test('allows a completed teacher to update their intro video', async () => {
    const agent = request.agent(app);
    await registerTeacher(agent);
    const user = await User.findOne({ email: 'newteacher@example.com' });
    await TeacherProfile.findOneAndUpdate(
      { user: user._id },
      {
        introVideoUrl: 'https://www.youtube.com/watch?v=oldVideoId',
        verification: { stage: 'complete', documentsSubmitted: true },
      }
    );

    const res = await agent
      .put('/api/v1/onboarding/teacher/intro-video')
      .send({ introVideoUrl: 'https://www.youtube.com/watch?v=newVideoId' });

    expect(res.status).toBe(200);
    expect(res.body.data.profile.verification.stage).toBe('complete');
    expect(res.body.data.profile.introVideoUrl).toBe('https://www.youtube.com/watch?v=newVideoId');
  });
});
