import { createServer } from 'node:http';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { initSocket } from './realtime/socket.js';

async function main() {
  await connectDB();

  const app = createApp();
  const httpServer = createServer(app);
  const io = initSocket(httpServer);
  app.set('io', io);

  httpServer.listen(env.PORT, () => {
    console.log(`TeamBoard API listening on port ${env.PORT} (${env.NODE_ENV})`);
    console.log(`Allowed client origins: ${env.clientOrigins.join(', ')}`);
  });

  const shutdown = (signal: string) => {
    console.log(`${signal} received, shutting down gracefully...`);
    io.close();
    httpServer.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
