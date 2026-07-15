import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/user.model.js';
import { signOAuthTransferToken } from '../src/services/token.service.js';

describe('OAuth session exchange', () => {
  test('exchanges a short-lived OAuth transfer token for a frontend session token', async () => {
    const user = await User.create({
      name: 'Google User',
      email: 'google-user@example.com',
      isEmailVerified: true,
    });
    const transferToken = signOAuthTransferToken(user);

    const res = await request(app).post('/api/v1/auth/oauth/exchange').send({ token: transferToken });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.cookieName).toBe('lumoro_token');
    expect(res.body.data.destination).toBe('/onboarding/role');
    expect(res.body.data.user.email).toBe('google-user@example.com');
  });

  test('rejects invalid OAuth transfer tokens', async () => {
    const res = await request(app).post('/api/v1/auth/oauth/exchange').send({ token: 'not-a-real-token' });

    expect(res.status).toBe(401);
  });
});
