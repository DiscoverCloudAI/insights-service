/**
 * @file request-logger.middleware.ts
 * @description Structured request logging middleware for the Insights Service.
 * Fires on `res.finish` so both the HTTP status code and response latency
 * are available. Must be mounted after the `requestId` middleware so that
 * `req.id` is populated for every log entry.
 */

import { NextFunction, Request, Response } from 'express';
import { logger } from '../utils/logger.utils';

/**
 * @description Express middleware that logs each HTTP request as a structured Pino entry.
 * Log level is derived from the response status code:
 * - `error` for 5xx
 * - `warn` for 4xx
 * - `info` for all other statuses
 * @param req - Express request object.
 * @param res - Express response object.
 * @param next - Express next middleware function.
 * @returns
 */
export const requestLoggerMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const start = Date.now();

  res.on('finish', () => {
    const latencyMs = Date.now() - start;
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';

    logger[level](
      {
        requestId: req.id,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        latencyMs,
        ip: req.ip,
      },
      `${req.method} ${req.path} ${res.statusCode} ${latencyMs}ms`,
    );
  });

  next();
};
