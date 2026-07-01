/**
 * @file logger.utils.ts
 * @description Singleton Pino logger for the Insights Service.
 * Provides an ILogger-compatible wrapper around Pino.
 * Import this wherever structured logging is required.
 * Passed to RequireAuthMiddleware via the ILogger interface in app.ts
 * and injected into InsightsService for structured inbound-push logging.
 */

import { getEnv, ILogger, createPinoAdapter } from '@discover-cloud/shared';
import pino from 'pino';

export const logger: ILogger = createPinoAdapter(
  pino({
    level: getEnv('LOG_LEVEL'),
    transport:
      process.env.NODE_ENV !== 'production'
        ? {
            target: 'pino-pretty',
            options: {
              colorize: true,
            },
          }
        : undefined,
    base: {
      service: 'insights-service',
    },
  }),
);
