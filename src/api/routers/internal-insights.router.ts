/**
 * @file internal-insights.router.ts
 * @description Express router for internal bulk-ingestion + report-completion
 * endpoints, called by cloud-service sync jobs and background workers.
 * Auth: service-to-service (mTLS/API key) — no per-user permission checks.
 */

import { Validator } from '@discover-cloud/shared';
import { RequestHandler, Router } from 'express';
import { InternalIngestionController } from '../controllers/internal-ingestion.controller';
import { InternalReportsController } from '../controllers/internal-reports.controller';
import {
  CreateAlertBodySchema,
  CreateIngestionSnapshotBodySchema,
  IdParamSchema,
  MarkDeletedBodySchema,
  MarkStaleBodySchema,
  PushBudgetBodySchema,
  PushCostBodySchema,
  PushExchangeRatesBodySchema,
  PushRecommendationsBodySchema,
  PushResourceBodySchema,
  PushResourceEventsBodySchema,
  ResolveByAccountBodySchema,
  UpdateReportBodySchema,
} from '../schemas';

/**
 * @description Configures and returns the createInternalInsightsRouter.
 *
 * Endpoints:
 * - POST /cost-records/bulk
 * - POST /resource-records/bulk
 * - POST /resource-records/mark-deleted
 * - POST /resource-events/bulk
 * - POST /budget-snapshots/bulk
 * - POST /recommendations/bulk
 * - PATCH /recommendations/mark-stale
 * - POST /ingestion-snapshots
 * - POST /exchange-rates/bulk
 * - POST /alerts
 * - PATCH /alerts/resolve-by-account
 * - PATCH /reports/:id
 *
 * @param ingestionController - The InternalIngestionController parameter.
 * @param reportsController - The InternalReportsController parameter.
 * @param requireServiceAuth - The requireServiceAuth parameter.
 * @returns The Router result.
 */
export const createInternalInsightsRouter = (
  ingestionController: InternalIngestionController,
  reportsController: InternalReportsController,
  requireServiceAuth: RequestHandler,
): Router => {
  const router = Router();

  // All internal routes require service-to-service auth, not a user JWT.
  router.use(requireServiceAuth);

  // POST /cost-records/bulk
  router.post(
    '/cost-records/bulk',
    Validator.validate(PushCostBodySchema, 'body'),
    ingestionController.pushCosts,
  );

  // POST /resource-records/bulk
  router.post(
    '/resource-records/bulk',
    Validator.validate(PushResourceBodySchema, 'body'),
    ingestionController.pushResources,
  );

  // POST /resource-records/mark-deleted
  router.post(
    '/resource-records/mark-deleted',
    Validator.validate(MarkDeletedBodySchema, 'body'),
    ingestionController.markResourcesDeleted,
  );

  // POST /resource-events/bulk
  router.post(
    '/resource-events/bulk',
    Validator.validate(PushResourceEventsBodySchema, 'body'),
    ingestionController.pushResourceEvents,
  );

  // POST /budget-snapshots/bulk
  router.post(
    '/budget-snapshots/bulk',
    Validator.validate(PushBudgetBodySchema, 'body'),
    ingestionController.pushBudgets,
  );

  // POST /recommendations/bulk
  router.post(
    '/recommendations/bulk',
    Validator.validate(PushRecommendationsBodySchema, 'body'),
    ingestionController.pushRecommendations,
  );

  // PATCH /recommendations/mark-stale
  router.patch(
    '/recommendations/mark-stale',
    Validator.validate(MarkStaleBodySchema, 'body'),
    ingestionController.markRecommendationsStale,
  );

  // POST /ingestion-snapshots
  router.post(
    '/ingestion-snapshots',
    Validator.validate(CreateIngestionSnapshotBodySchema, 'body'),
    ingestionController.createIngestionSnapshot,
  );

  // POST /exchange-rates/bulk
  router.post(
    '/exchange-rates/bulk',
    Validator.validate(PushExchangeRatesBodySchema, 'body'),
    ingestionController.pushExchangeRates,
  );

  // POST /alerts
  router.post(
    '/alerts',
    Validator.validate(CreateAlertBodySchema, 'body'),
    ingestionController.createAlert,
  );

  // PATCH /alerts/resolve-by-account
  router.patch(
    '/alerts/resolve-by-account',
    Validator.validate(ResolveByAccountBodySchema, 'body'),
    ingestionController.resolveAlertsByAccount,
  );

  // Report generation completion hook
  // PATCH /reports/:id
  router.patch(
    '/reports/:id',
    Validator.validate(IdParamSchema, 'params'),
    Validator.validate(UpdateReportBodySchema, 'body'),
    reportsController.update,
  );

  return router;
};
