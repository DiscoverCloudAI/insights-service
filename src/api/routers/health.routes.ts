/**
 * @file health.routes.ts
 * @description Express router for health-check endpoints.
 * Mounts liveness and readiness probes consumed by Kubernetes and load balancers.
 */

import { Router } from 'express';
import { HealthController } from '../controllers/health.controller';

/**
 * Creates and returns the health-check router.
 *
 * Routes:
 * - GET /health        — liveness probe
 * - GET /health/ready  — readiness probe (checks database connectivity)
 *
 * @param {HealthController} controller - Health controller instance.
 * @returns {Router} Configured Express router.
 */
export const createHealthRoutes = (controller: HealthController): Router => {
  const router = Router();

  router.get('/', controller.liveness);
  router.get('/ready', controller.readiness);

  return router;
};
