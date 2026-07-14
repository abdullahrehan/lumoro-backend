import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { env } from './env.js';
import { User } from '../models/user.model.js';

if (env.google.enabled) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.google.clientId,
        clientSecret: env.google.clientSecret,
        callbackURL: env.google.callbackUrl,
        passReqToCallback: true,
      },
      async (req, accessToken, refreshToken, params, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value?.toLowerCase();
          if (!email) return done(new Error('Google account has no email'));

          let user = await User.findOne({ $or: [{ googleId: profile.id }, { email }] });
          const grantedCalendar = Boolean(params?.scope?.includes('calendar'));

          if (!user) {
            user = await User.create({
              name: profile.displayName || email.split('@')[0],
              email,
              googleId: profile.id,
              avatarUrl: profile.photos?.[0]?.value || '',
              isEmailVerified: true,
              googleCalendar: grantedCalendar
                ? { connected: true, accessToken, refreshToken, scope: params?.scope }
                : { connected: false },
            });
          } else {
            user.googleId = user.googleId || profile.id;
            user.isEmailVerified = true;
            if (grantedCalendar) {
              user.googleCalendar = { connected: true, accessToken, refreshToken, scope: params?.scope };
            }
            await user.save();
          }

          done(null, user);
        } catch (err) {
          done(err);
        }
      }
    )
  );
}

export default passport;
