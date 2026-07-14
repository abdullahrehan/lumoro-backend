import request from 'supertest';
import app from '../src/app.js';

describe('Auth', () => {
  const credentials = { name: 'Test Parent', email: 'parent@example.com', password: 'Password123' };

  test('registers a new user and returns a safe user object', async () => {
    const res = await request(app).post('/api/v1/auth/register').send(credentials);
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe(credentials.email);
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.headers['set-cookie']).toBeDefined();
  });

  test('rejects duplicate registration', async () => {
    await request(app).post('/api/v1/auth/register').send(credentials);
    const res = await request(app).post('/api/v1/auth/register').send(credentials);
    expect(res.status).toBe(409);
  });

  test('logs in with correct credentials', async () => {
    await request(app).post('/api/v1/auth/register').send(credentials);
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: credentials.email, password: credentials.password });
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(credentials.email);
  });

  test('rejects login with wrong password', async () => {
    await request(app).post('/api/v1/auth/register').send(credentials);
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: credentials.email, password: 'WrongPassword' });
    expect(res.status).toBe(401);
  });

  test('rejects /me without a session', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  test('selects a role once and blocks a second selection', async () => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/register').send(credentials);
    const first = await agent.post('/api/v1/auth/select-role').send({ role: 'student' });
    expect(first.status).toBe(200);
    expect(first.body.data.user.role).toBe('student');

    const second = await agent.post('/api/v1/auth/select-role').send({ role: 'teacher' });
    expect(second.status).toBe(409);
  });

  test('forgot-password never reveals whether the account exists', async () => {
    const res = await request(app).post('/api/v1/auth/forgot-password').send({ email: 'nobody@example.com' });
    expect(res.status).toBe(200);
  });
});
