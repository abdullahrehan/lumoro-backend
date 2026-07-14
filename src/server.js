import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { initSocket } from './realtime/socket.js';

async function start() {
  try {
    await connectDatabase();
    const httpServer = http.createServer(app);
    initSocket(httpServer);
    const server = httpServer.listen(env.port, () => {
      console.log(`[server] Lumoro API listening on http://localhost:${env.port}`);
    });

    const shutdown = () => {
      console.log('[server] shutting down...');
      server.close(() => process.exit(0));
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[server] failed to start:', err);
    process.exit(1);
  }
}

start();
