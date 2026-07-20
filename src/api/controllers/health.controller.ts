/**
 * @file health.controller.ts
 * @description Controller for liveness and readiness probes.
 */

import { PrismaClient } from '@prisma/client';
import { Request, Response } from 'express';

/**
 * Controller exposing standardized health probes utilized by Kubernetes
 * and internal load balancers to determine service liveness and readiness.
 */
export class HealthController {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * GET /health
   *
   * Simple liveness probe. Indicates that the HTTP server is successfully accepting
   * connections. Does not evaluate backend dependencies.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public liveness = (req: Request, res: Response): void => {
    res.status(200).json({ status: 'UP' });
  };

  /**
   * GET /health/ready
   *
   * Deep readiness probe. Evaluates connectivity to all critical downstream dependencies
   * (e.g., PostgreSQL database) to determine if the service is fully prepared to handle traffic.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public readiness = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      res.status(200).json({ status: 'READY' });
    } catch (_err) {
      res.status(503).json({ status: 'DOWN' });
    }
  };
}

