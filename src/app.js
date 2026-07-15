import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import path from 'node:path';
import passport from './config/passport.js';
import { env } from './config/env.js';
import { isAllowedOrigin } from './config/cors.js';
import router from './routes/index.js';
import { notFoundMiddleware, errorMiddleware } from './middlewares/error.middleware.js';

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      callback(null, isAllowedOrigin(origin));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(passport.initialize());
if (env.nodeEnv !== 'test') app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));
app.use('/uploads', (req, res) => {
  res
    .status(404)
    .type('text/plain')
    .send('Uploaded file not found. If this is production, make sure Cloudinary is configured and re-upload the file.');
});
app.use('/assets', express.static(path.resolve(process.cwd(), 'assets')));

app.use('/api/v1', router);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
