/**
 * @file insights.router.ts
 * @description Express router for public insights-service endpoints, called
 * by the API gateway on behalf of the frontend.
 *
 * Permission strategy mirrors organization.router.ts:
 *  - Read endpoints require the viewer-level permission for that resource.
 *  - Mutating endpoints (apply/dismiss, acknowledge/resolve, create report)
 *    require the relevant write permission.
 *  - All routes are scoped by workspaceId (query or derivable from body) —
 *    requireWorkspacePermission checks membership the same way
 *    requireOrgPermission does for organizations.
 */

import { Permission, requireUser, Validator } from '@discover-cloud/shared';
import { RequestHandler, Router } from 'express';
import { AlertController } from '../controllers/alert.controller';
import { BudgetSnapshotController } from '../controllers/budget-snapshot.controller';
import { CostRecordController } from '../controllers/cost-record.controller';
import { DashboardController } from '../controllers/dashboard.controller';
import { ExchangeRateController } from '../controllers/exchange-rate.controller';
import { IngestionSnapshotController } from '../controllers/ingestion-snapshot.controller';
import { RecommendationController } from '../controllers/recommendation.controller';
import { ReportController } from '../controllers/report.controller';
import { ResourceEventController } from '../controllers/resource-event.controller';
import { ResourceRecordController } from '../controllers/resource-record.controller';
import {
  AlertsQuerySchema,
  BudgetBreachedQuerySchema,
  BudgetLatestQuerySchema,
  CostRecordsQuerySchema,
  CostSummaryQuerySchema,
  CostTimeSeriesQuerySchema,
  CreateReportBodySchema,
  DashboardSummaryQuerySchema,
  ExchangeRateLatestQuerySchema,
  IdParamSchema,
  IngestionSnapshotsQuerySchema,
  RecommendationsQuerySchema,
  ReportsQuerySchema,
  ResourceEventsQuerySchema,
  ResourceHistoryQuerySchema,
  ResourceIdParamSchema,
  ResourceLatestQuerySchema,
  UpdateAlertBodySchema,
  UpdateRecommendationBodySchema,
} from '../schemas';

/**
 * @description Configures and returns the createInsightsRouter.
 *
 * Endpoints:
 * - GET /cost-records
 * - GET /cost-records/summary
 * - GET /cost-records/time-series
 * - GET /resource-records/latest
 * - GET /resource-records/:id/history
 * - GET /resource-events
 * - GET /budget-snapshots/latest
 * - GET /budget-snapshots/breached
 * - GET /recommendations
 * - PATCH /recommendations/:id
 * - GET /alerts
 * - PATCH /alerts/:id
 * - POST /reports
 * - GET /reports
 * - GET /exchange-rates/latest
 * - GET /ingestion-snapshots
 * - GET /dashboard/summary
 *
 * @param costRecordController - The CostRecordController parameter.
 * @param resourceRecordController - The ResourceRecordController parameter.
 * @param resourceEventController - The ResourceEventController parameter.
 * @param budgetSnapshotController - The BudgetSnapshotController parameter.
 * @param recommendationController - The RecommendationController parameter.
 * @param alertController - The AlertController parameter.
 * @param reportController - The ReportController parameter.
 * @param exchangeRateController - The ExchangeRateController parameter.
 * @param ingestionSnapshotController - The IngestionSnapshotController parameter.
 * @param dashboardController - The DashboardController parameter.
 * @param auth - The auth parameter.
 * @param requireWorkspacePermission - The requireWorkspacePermission parameter.
 * @returns The Router result.
 */
export const createInsightsRouter = (
  costRecordController: CostRecordController,
  resourceRecordController: ResourceRecordController,
  resourceEventController: ResourceEventController,
  budgetSnapshotController: BudgetSnapshotController,
  recommendationController: RecommendationController,
  alertController: AlertController,
  reportController: ReportController,
  exchangeRateController: ExchangeRateController,
  ingestionSnapshotController: IngestionSnapshotController,
  dashboardController: DashboardController,
  auth: RequestHandler,
  requireWorkspacePermission: (permission: Permission) => RequestHandler,
  resolveVisibility: RequestHandler,
): Router => {
  const router = Router();

  // All public insights routes require a verified user JWT
  router.use(auth, requireUser);
  router.use(resolveVisibility);

  // ─── Cost Records ────────────────────────────────────────────────────────

  // GET /cost-records
  router.get(
    '/cost-records',
    Validator.validate(CostRecordsQuerySchema, 'query'),
    requireWorkspacePermission(Permission.COST_VIEW),
    costRecordController.list,
  );

  // GET /cost-records/summary
  router.get(
    '/cost-records/summary',
    Validator.validate(CostSummaryQuerySchema, 'query'),
    requireWorkspacePermission(Permission.COST_VIEW),
    costRecordController.getSummary,
  );

  // GET /cost-records/time-series
  router.get(
    '/cost-records/time-series',
    Validator.validate(CostTimeSeriesQuerySchema, 'query'),
    requireWorkspacePermission(Permission.COST_VIEW),
    costRecordController.getTimeSeries,
  );

  // ─── Resource Records ────────────────────────────────────────────────────

  // GET /resource-records/latest
  router.get(
    '/resource-records/latest',
    Validator.validate(ResourceLatestQuerySchema, 'query'),
    requireWorkspacePermission(Permission.CLOUD_RESOURCE_VIEW),
    resourceRecordController.findLatest,
  );

  // GET /resource-records/:id/history
  router.get(
    '/resource-records/:id/history',
    Validator.validate(ResourceIdParamSchema, 'params'),
    Validator.validate(ResourceHistoryQuerySchema, 'query'),
    requireWorkspacePermission(Permission.CLOUD_RESOURCE_VIEW),
    resourceRecordController.getHistory,
  );

  // ─── Resource Events ─────────────────────────────────────────────────────

  // GET /resource-events
  router.get(
    '/resource-events',
    Validator.validate(ResourceEventsQuerySchema, 'query'),
    requireWorkspacePermission(Permission.CLOUD_RESOURCE_VIEW),
    resourceEventController.list,
  );

  // ─── Budget Snapshots ────────────────────────────────────────────────────

  // GET /budget-snapshots/latest
  router.get(
    '/budget-snapshots/latest',
    Validator.validate(BudgetLatestQuerySchema, 'query'),
    requireWorkspacePermission(Permission.BUDGET_VIEW),
    budgetSnapshotController.findLatest,
  );

  // GET /budget-snapshots/breached
  router.get(
    '/budget-snapshots/breached',
    Validator.validate(BudgetBreachedQuerySchema, 'query'),
    requireWorkspacePermission(Permission.BUDGET_VIEW),
    budgetSnapshotController.findBreached,
  );

  // ─── Recommendations ─────────────────────────────────────────────────────

  // GET /recommendations
  router.get(
    '/recommendations',
    Validator.validate(RecommendationsQuerySchema, 'query'),
    requireWorkspacePermission(Permission.RECOMMENDATION_VIEW),
    recommendationController.list,
  );

  // PATCH /recommendations/:id
  router.patch(
    '/recommendations/:id',
    Validator.validate(IdParamSchema, 'params'),
    Validator.validate(UpdateRecommendationBodySchema, 'body'),
    requireWorkspacePermission(Permission.RECOMMENDATION_APPLY),
    recommendationController.updateStatus,
  );

  // ─── Alerts ───────────────────────────────────────────────────────────────

  // GET /alerts
  router.get(
    '/alerts',
    Validator.validate(AlertsQuerySchema, 'query'),
    requireWorkspacePermission(Permission.ALERT_RULE_VIEW),
    alertController.list,
  );

  // PATCH /alerts/:id
  router.patch(
    '/alerts/:id',
    Validator.validate(IdParamSchema, 'params'),
    Validator.validate(UpdateAlertBodySchema, 'body'),
    requireWorkspacePermission(Permission.ALERT_RULE_UPDATE),
    alertController.updateStatus,
  );

  // ─── Reports ──────────────────────────────────────────────────────────────

  // POST /reports
  router.post(
    '/reports',
    Validator.validate(CreateReportBodySchema, 'body'),
    requireWorkspacePermission(Permission.REPORT_CREATE),
    reportController.create,
  );

  // GET /reports
  router.get(
    '/reports',
    Validator.validate(ReportsQuerySchema, 'query'),
    requireWorkspacePermission(Permission.REPORT_VIEW),
    reportController.list,
  );

  // ─── Exchange Rates ──────────────────────────────────────────────────────

  // GET /exchange-rates/latest
  router.get(
    '/exchange-rates/latest',
    Validator.validate(ExchangeRateLatestQuerySchema, 'query'),
    exchangeRateController.findLatest, // not workspace-scoped — global FX data
  );

  // ─── Ingestion Snapshots ─────────────────────────────────────────────────

  // GET /ingestion-snapshots
  router.get(
    '/ingestion-snapshots',
    Validator.validate(IngestionSnapshotsQuerySchema, 'query'),
    requireWorkspacePermission(Permission.INVENTORY_VIEW),
    ingestionSnapshotController.list,
  );

  // ─── Dashboard (composed — optional) ────────────────────────────────────

  // GET /dashboard/summary
  router.get(
    '/dashboard/summary',
    Validator.validate(DashboardSummaryQuerySchema, 'query'),
    requireWorkspacePermission(Permission.COST_VIEW),
    dashboardController.getSummary,
  );

  return router;
};
