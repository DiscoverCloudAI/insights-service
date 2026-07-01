/**
 * @file server.ts
 * @description Insights Service entry point. Connects to PostgreSQL (TimescaleDB) via Prisma,
 * starts the HTTP server, and wires up graceful shutdown for SIGTERM/SIGINT.
 * Disconnects both Prisma and the Redis permission cache in parallel on shutdown.
 */

import { logger } from '@api/utils/logger.utils';
import { getEnv } from '@discover-cloud/shared';
import prisma from '@infrastructure/database/prisma/prisma-client';
import { app, permissionCache } from './app';

const PORT = Number(getEnv('PORT'));

/**
 * Bootstraps the Insights Service.
 *
 * Steps:
 * 1. Connect Prisma to PostgreSQL (TimescaleDB).
 * 2. Start the Express HTTP server.
 * 3. Register signal handlers for graceful shutdown.
 *
 * @returns {Promise<void>}
 */
async function start(): Promise<void> {
  await prisma.$connect();
  logger.info('PostgreSQL (TimescaleDB) connected');

  const server = app.listen(PORT, () => {
    logger.info({ port: PORT }, 'Insights Service listening');
  });

  /**
   * Graceful shutdown handler.
   * 1. Drains in-flight HTTP requests (10 s timeout).
   * 2. Disconnects Prisma and Redis in parallel — neither depends on the other.
   *
   * @param {string} signal - OS signal that triggered the shutdown.
   * @returns {Promise<void>}
   */
  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Shutdown signal received');

    await Promise.race([
      new Promise<void>((resolve, reject) => {
        server.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      }),
      new Promise<void>((resolve) => setTimeout(resolve, 10_000)),
    ]);
    logger.info('HTTP server closed');

    await Promise.allSettled([
      prisma.$disconnect().then(() => logger.info('PostgreSQL disconnected')),
      permissionCache.disconnect().then(() => logger.info('Redis disconnected')),
    ]);

    logger.info('Insights Service shutdown complete');
    process.exit(0);
  };

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });

  process.on('unhandledRejection', (reason) => {
    logger.error({ reason }, 'Unhandled promise rejection');
  });

  process.on('uncaughtException', (err) => {
    logger.error({ err }, 'Uncaught exception — shutting down');
    process.exit(1);
  });
}

start().catch((err: unknown) => {
  logger.error({ err }, 'Insights Service failed to start');
  process.exit(1);
});
