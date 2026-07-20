/**
 * @file app.ts
 * @description Express application factory for the Insights Service.
 * Wires up global middleware, auth boundary, repositories, services,
 * controllers, and routers in dependency-injection order.
 * Exports both `app` and `permissionCache` so server.ts can disconnect
 * Redis during graceful shutdown.
 */

import '@discover-cloud/shared';
import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';

/* ---------------------------------------------------------------------------
   Shared utilities and middleware factories
--------------------------------------------------------------------------- */
import {
  createGlobalErrorHandler,
  createRequireWorkspacePermission,
  getEnv,
  PermissionCacheService,
  requestContext,
  RequireAuthMiddleware,
  requireMachine,
  UserJwtVerifier,
  MachineTokenClient,
  ServiceClient,
} from '@discover-cloud/shared';

/* ---------------------------------------------------------------------------
   Local middleware
--------------------------------------------------------------------------- */
import { requestLoggerMiddleware } from './api/middleware/request-logger.middleware';

/* ---------------------------------------------------------------------------
   Infrastructure — database, clients, config
--------------------------------------------------------------------------- */
import prisma from './infrastructure/database/prisma/prisma-client';
import { PrismaUnitOfWork } from './infrastructure/database/prisma/prisma-unit-of-work';
import { mqClient } from './infrastructure/rabbitmq/rabbitmq.client';
import { VisibilityClient } from './infrastructure/clients/visibility.client';

/* ---------------------------------------------------------------------------
   Application services — business logic layer
--------------------------------------------------------------------------- */
import { VisibilityScopeService } from './application/services/visibility-scope.service';
import { AlertService } from './application/services/alert.service';
import { BudgetSnapshotService } from './application/services/budget-snapshot.service';
import { CloudAccountPurgeService } from './application/services/cloud-account-purge.service';
import { CostRecordService } from './application/services/cost-record.service';
import { DashboardService } from './application/services/dashboard.service';
import { ExchangeRateService } from './application/services/exchange-rate.service';
import { IngestionSnapshotService } from './application/services/ingestion-snapshot.service';
import { RecommendationService } from './application/services/recommendation.service';
import { ReportService } from './application/services/report.service';
import { ResourceEventService } from './application/services/resource-event.service';
import { ResourceRecordService } from './application/services/resource-record.service';

/* ---------------------------------------------------------------------------
   Controllers — thin HTTP adapters
--------------------------------------------------------------------------- */
import { AlertController } from './api/controllers/alert.controller';
import { BudgetSnapshotController } from './api/controllers/budget-snapshot.controller';
import { CostRecordController } from './api/controllers/cost-record.controller';
import { DashboardController } from './api/controllers/dashboard.controller';
import { ExchangeRateController } from './api/controllers/exchange-rate.controller';
import { HealthController } from './api/controllers/health.controller';
import { IngestionSnapshotController } from './api/controllers/ingestion-snapshot.controller';
import { InternalIngestionController } from './api/controllers/internal-ingestion.controller';
import { InternalReportsController } from './api/controllers/internal-reports.controller';
import { RecommendationController } from './api/controllers/recommendation.controller';
import { ReportController } from './api/controllers/report.controller';
import { createResolveVisibilityMiddleware } from './api/middleware/resolve-visibility.middleware';
import { ResourceEventController } from './api/controllers/resource-event.controller';
import { ResourceRecordController } from './api/controllers/resource-record.controller';

/* ---------------------------------------------------------------------------
   Routers
--------------------------------------------------------------------------- */
import { createHealthRoutes } from './api/routers/health.routes';
import { createInsightsRouter } from './api/routers/insights.router';
import { createInternalInsightsRouter } from './api/routers/internal-insights.router';

import { logger } from './api/utils/logger.utils';

/* ===========================================================================
   Express Application
=========================================================================== */
export const app = express();

/* ---------------------------------------------------------------------------
   1. Global middleware — order matters for security, cookies, tracing, logging
--------------------------------------------------------------------------- */
app.use(requestContext);
app.use(requestLoggerMiddleware);
app.use(express.json({ limit: '10mb' }));
app.use(
  cors({
    origin: (getEnv('ALLOWED_ORIGINS') || '').split(','),
    credentials: true,
  }),
);
app.use(helmet());

/* ---------------------------------------------------------------------------
   2. Auth boundary — JWT verification and permission guards
   permissionCache is exported so server.ts can call disconnect() on shutdown.
--------------------------------------------------------------------------- */
export const permissionCache = new PermissionCacheService();
const jwtVerifier = new UserJwtVerifier();
const authMiddleware = new RequireAuthMiddleware(jwtVerifier, logger);
const requireAuth = authMiddleware.handle;

// Create permission middleware
// Fallback resolver logs warning because user-service should pre-populate the cache
const { requireWorkspacePermission } = createRequireWorkspacePermission(
  permissionCache,
  async (accountId, workspaceId) => {
    logger.warn(
      { accountId, workspaceId },
      'Permission cache miss in insights-service. Relying on user-service cache.',
    );

    return [];
  },
);

/* ---------------------------------------------------------------------------
   3. Infrastructure
--------------------------------------------------------------------------- */
const uow = new PrismaUnitOfWork(prisma);

const machineTokenClient = new MachineTokenClient(
  getEnv('USER_SERVICE_URL') || 'http://localhost:3001',
  'insights-service',
  getEnv('JWT_SECRET'),
);
const serviceClient = new ServiceClient(getEnv('USER_SERVICE_URL') || 'http://localhost:3001');
const visibilityClient = new VisibilityClient(serviceClient, machineTokenClient);

/* ---------------------------------------------------------------------------
   4. Application services — inject repositories and infrastructure dependencies
--------------------------------------------------------------------------- */
const visibilityScopeService = new VisibilityScopeService(visibilityClient);

const alertService = new AlertService(uow);
const budgetSnapshotService = new BudgetSnapshotService(uow);

export const purgeService = new CloudAccountPurgeService(uow, logger);
export const costRecordService = new CostRecordService(uow);
const dashboardService = new DashboardService(uow);
const exchangeRateService = new ExchangeRateService(uow);

export const ingestionSnapshotService = new IngestionSnapshotService(uow);
const recommendationService = new RecommendationService(uow);
const reportService = new ReportService(uow, mqClient);
const resourceEventService = new ResourceEventService(uow);

export const resourceRecordService = new ResourceRecordService(uow);
export const budgetSnapshotServiceExt = budgetSnapshotService;

/* ---------------------------------------------------------------------------
   5. Controllers — inject services
--------------------------------------------------------------------------- */
const alertController = new AlertController(alertService);
const budgetSnapshotController = new BudgetSnapshotController(budgetSnapshotService);
const costRecordController = new CostRecordController(costRecordService);
const dashboardController = new DashboardController(dashboardService);
const exchangeRateController = new ExchangeRateController(exchangeRateService);
const ingestionSnapshotController = new IngestionSnapshotController(ingestionSnapshotService);

const internalIngestionController = new InternalIngestionController(
  costRecordService,
  resourceRecordService,
  resourceEventService,
  budgetSnapshotService,
  recommendationService,
  ingestionSnapshotService,
  exchangeRateService,
  alertService,
);
const internalReportsController = new InternalReportsController(reportService);

const recommendationController = new RecommendationController(recommendationService);
const reportController = new ReportController(reportService);
const resourceEventController = new ResourceEventController(resourceEventService);
const resourceRecordController = new ResourceRecordController(resourceRecordService);
const healthController = new HealthController(prisma);

/* ---------------------------------------------------------------------------
   6. Routes — public and protected
   - /internal — protected by machine auth
   - /insights  — protected by user JWT
   - /health    — open (liveness + readiness probes)
--------------------------------------------------------------------------- */
app.use(
  '/internal',
  createInternalInsightsRouter(
    internalIngestionController,
    internalReportsController,
    requireMachine({ allowedServices: ['cloud-service'], logger }),
  ),
);

const resolveVisibility = createResolveVisibilityMiddleware(visibilityScopeService);

app.use(
  '/insights',
  createInsightsRouter(
    costRecordController,
    resourceRecordController,
    resourceEventController,
    budgetSnapshotController,
    recommendationController,
    alertController,
    reportController,
    exchangeRateController,
    ingestionSnapshotController,
    dashboardController,
    requireAuth,
    requireWorkspacePermission,
    resolveVisibility,
  ),
);

app.use('/health', createHealthRoutes(healthController));

/* ---------------------------------------------------------------------------
   7. Global error handler — must be the last registered middleware
--------------------------------------------------------------------------- */
app.use(createGlobalErrorHandler(logger));
