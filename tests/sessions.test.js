import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/user.model.js';
import { TeacherProfile } from '../src/models/teacher-profile.model.js';

async function registerAndLogin(agent, { name, email, role }) {
  await agent.post('/api/v1/auth/register').send({ name, email, password: 'Password123' });
  await agent.post('/api/v1/auth/select-role').send({ role });
}

describe('Free trial session flow', () => {
  test('student requests a free trial, teacher accepts, both can see it as upcoming', async () => {
    const studentAgent = request.agent(app);
    const teacherAgent = request.agent(app);

    await registerAndLogin(studentAgent, { name: 'Parent One', email: 'parent1@example.com', role: 'student' });
    await registerAndLogin(teacherAgent, { name: 'Teacher One', email: 'teacher1@example.com', role: 'teacher' });

    const teacherUser = await User.findOne({ email: 'teacher1@example.com' });
    await TeacherProfile.findOneAndUpdate(
      { user: teacherUser._id },
      {
        'verification.stage': 'complete',
        'gig.offersFreeTrial': true,
        'gig.monthlyPrice': 90,
        'gig.lecturesPerMonth': 4,
      }
    );

    const requestRes = await studentAgent
      .post('/api/v1/sessions/free-trial/request')
      .send({ teacherId: teacherUser._id.toString(), message: 'Looking forward to it!' });
    expect(requestRes.status).toBe(201);
    const sessionId = requestRes.body.data.session._id;

    const acceptRes = await teacherAgent
      .post(`/api/v1/sessions/${sessionId}/accept`)
      .send({ scheduledAt: new Date(Date.now() + 86400000).toISOString(), meetLink: 'https://meet.google.com/abc-defg-hij' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.session.status).toBe('scheduled');

    const upcomingForStudent = await studentAgent.get('/api/v1/sessions?scope=upcoming');
    expect(upcomingForStudent.body.data).toHaveLength(1);

    const upcomingForTeacher = await teacherAgent.get('/api/v1/sessions?scope=upcoming');
    expect(upcomingForTeacher.body.data).toHaveLength(1);
  });

  test('teacher can reject a free trial request', async () => {
    const studentAgent = request.agent(app);
    const teacherAgent = request.agent(app);

    await registerAndLogin(studentAgent, { name: 'Parent Two', email: 'parent2@example.com', role: 'student' });
    await registerAndLogin(teacherAgent, { name: 'Teacher Two', email: 'teacher2@example.com', role: 'teacher' });

    const teacherUser = await User.findOne({ email: 'teacher2@example.com' });
    await TeacherProfile.findOneAndUpdate({ user: teacherUser._id }, { 'verification.stage': 'complete', 'gig.offersFreeTrial': true });

    const requestRes = await studentAgent
      .post('/api/v1/sessions/free-trial/request')
      .send({ teacherId: teacherUser._id.toString() });
    const sessionId = requestRes.body.data.session._id;

    const rejectRes = await teacherAgent.post(`/api/v1/sessions/${sessionId}/reject`);
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.session.status).toBe('rejected');
  });
});
