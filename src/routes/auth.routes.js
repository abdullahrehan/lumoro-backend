import { Router } from 'express';
import passport from '../config/passport.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  selectRoleSchema,
} from '../validators/auth.validator.js';
import {
  register,
  login,
  logout,
  me,
  forgotPassword,
  resetPasswordHandler,
  verifyEmailHandler,
  resendVerificationHandler,
  selectRoleHandler,
  googleStatus,
  googleCallback,
  exchangeOAuthToken,
} from '../controllers/auth.controller.js';

const router = Router();

router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.post('/logout', logout);
router.get('/me', requireAuth, me);
router.post('/forgot-password', validateBody(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validateBody(resetPasswordSchema), resetPasswordHandler);
router.post('/verify-email', validateBody(verifyEmailSchema), verifyEmailHandler);
router.post('/resend-verification', validateBody(resendVerificationSchema), resendVerificationHandler);
router.post('/select-role', requireAuth, validateBody(selectRoleSchema), selectRoleHandler);
router.post('/oauth/exchange', exchangeOAuthToken);

router.get('/google/status', googleStatus);

if (env.google.enabled) {
  router.get(
    '/google',
    (req, res, next) => {
      const wantsCalendar = req.query.calendar === '1';
      const scope = ['profile', 'email'];
      if (wantsCalendar) scope.push('https://www.googleapis.com/auth/calendar.events');
      passport.authenticate('google', {
        scope,
        accessType: 'offline',
        prompt: 'consent',
        session: false,
      })(req, res, next);
    }
  );

  router.get(
    '/google/callback',
    passport.authenticate('google', { session: false, failureRedirect: `${env.clientBaseUrl}/auth/sign-in?error=google` }),
    googleCallback
  );
} else {
  router.get('/google', (req, res) => {
    res.redirect(`${env.clientBaseUrl}/auth/sign-in?error=google_not_configured`);
  });
}

export default router;
