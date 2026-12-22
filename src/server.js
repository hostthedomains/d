import cron from 'node-cron';
import { env } from './config/env.js';
import { connectDb, disconnectDb } from './config/db.js';
import { app } from './app.js';
import { expireMemberships } from './services/membership.service.js';
import { logger } from './utils/logger.js';

await connectDb();

const expire = () =>
  expireMemberships()
    .then((count) => count && logger.info('Memberships expired', { count }))
    .catch((err) => logger.error('Expiry job failed', { error: err.message }));

await expire();
const job = cron.schedule('0 * * * *', expire);
const server = app.listen(env.PORT, () => logger.info(`PandaFit API listening on ${env.PORT}`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    job.stop();
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
