import { MongoMemoryServer } from 'mongodb-memory-server';
import path from 'node:path';
import fs from 'node:fs';

/**
 * Convenience local MongoDB for development when no real MongoDB/Atlas URI is configured.
 * Runs a real mongod binary (downloaded once by mongodb-memory-server) on a fixed port with
 * a persistent data directory, so data survives restarts. Not for production use — set
 * MONGODB_URI to a real MongoDB Atlas cluster for staging/production.
 */
const PORT = 27019;
const DB_PATH = path.resolve(process.cwd(), '.mongo-data');

async function main() {
  fs.mkdirSync(DB_PATH, { recursive: true });
  const mongod = await MongoMemoryServer.create({
    instance: { port: PORT, dbPath: DB_PATH, storageEngine: 'wiredTiger' },
  });
  console.log(`[dev-db] MongoDB running at ${mongod.getUri()}`);
  console.log('[dev-db] set MONGODB_URI=mongodb://127.0.0.1:%d/lumoro in backend/.env', PORT);
  console.log('[dev-db] press Ctrl+C to stop');

  const shutdown = async () => {
    await mongod.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[dev-db] failed to start:', err);
  process.exit(1);
});
