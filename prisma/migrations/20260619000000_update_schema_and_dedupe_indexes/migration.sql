-- CreateEnum
CREATE TYPE "ResourceEventType" AS ENUM ('CREATED', 'UPDATED', 'DELETED', 'STATUS_CHANGED', 'CONFIG_CHANGED', 'TAG_CHANGED', 'SECURITY_CHANGED', 'COST_CHANGED');

-- CreateEnum
CREATE TYPE "Severity" AS ENUM ('INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "RecommendationCategory" AS ENUM ('COST', 'SECURITY', 'PERFORMANCE', 'RELIABILITY');

-- CreateEnum
CREATE TYPE "RecommendationStatus" AS ENUM ('OPEN', 'APPLIED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED');

-- CreateEnum
CREATE TYPE "AnomalyStatus" AS ENUM ('ACTIVE', 'ACKNOWLEDGED', 'RESOLVED');

-- CreateEnum
CREATE TYPE "SnapshotStatus" AS ENUM ('SUCCESS', 'PARTIAL', 'FAILED');

-- CreateEnum
CREATE TYPE "ReportType" AS ENUM ('COST', 'RESOURCE', 'SECURITY', 'COMPLIANCE', 'EXECUTIVE');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('PENDING', 'GENERATING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "ReportFormat" AS ENUM ('PDF', 'CSV', 'EXCEL');

-- CreateEnum
CREATE TYPE "BudgetPeriod" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'ANNUAL');

-- DropIndex
DROP INDEX "budget_records_cloudAccountId_name_key";

-- DropIndex
DROP INDEX "budget_records_cloudAccountId_recordedAt_idx";

-- DropIndex
DROP INDEX "budget_records_userId_recordedAt_idx";

-- DropIndex
DROP INDEX "cost_records_userId_periodStart_idx";

-- DropIndex
DROP INDEX "resource_records_cloudAccountId_recordedAt_idx";

-- DropIndex
DROP INDEX "resource_records_cloudAccountId_resourceId_key";

-- DropIndex
DROP INDEX "resource_records_userId_recordedAt_idx";

-- AlterTable
ALTER TABLE "budget_records" DROP CONSTRAINT "budget_records_pkey",
DROP COLUMN "userId",
ADD COLUMN     "normalizedActualSpend" DECIMAL(18,6) NOT NULL,
ADD COLUMN     "normalizedCurrency" TEXT NOT NULL DEFAULT 'USD',
ADD COLUMN     "normalizedForecastSpend" DECIMAL(18,6) NOT NULL,
ADD COLUMN     "normalizedLimitAmount" DECIMAL(18,6) NOT NULL,
ADD COLUMN     "provider" "CloudProvider" NOT NULL,
ADD COLUMN     "workspaceId" TEXT NOT NULL,
ALTER COLUMN "limitAmount" SET DATA TYPE DECIMAL(18,6),
ALTER COLUMN "currency" DROP DEFAULT,
ALTER COLUMN "actualSpend" SET DATA TYPE DECIMAL(18,6),
ALTER COLUMN "forecastSpend" SET DATA TYPE DECIMAL(18,6),
DROP COLUMN "period",
ADD COLUMN     "period" "BudgetPeriod" NOT NULL,
ADD CONSTRAINT "budget_records_pkey" PRIMARY KEY ("id", "recordedAt");

-- AlterTable
ALTER TABLE "cost_records" DROP CONSTRAINT "cost_records_pkey",
DROP COLUMN "userId",
ADD COLUMN     "exchangeRateId" TEXT,
ADD COLUMN     "normalizedAmount" DECIMAL(18,6) NOT NULL,
ADD COLUMN     "normalizedCurrency" TEXT NOT NULL DEFAULT 'USD',
ADD COLUMN     "resourceId" TEXT,
ADD COLUMN     "workspaceId" TEXT NOT NULL,
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(18,6),
ALTER COLUMN "currency" DROP DEFAULT,
ADD CONSTRAINT "cost_records_pkey" PRIMARY KEY ("id", "periodStart");

-- AlterTable
ALTER TABLE "resource_records" DROP CONSTRAINT "resource_records_pkey",
DROP COLUMN "userId",
ADD COLUMN     "firstSeenAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "isChanged" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastSeenAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "workspaceId" TEXT NOT NULL,
ADD CONSTRAINT "resource_records_pkey" PRIMARY KEY ("id", "recordedAt");

-- CreateTable
CREATE TABLE "exchange_rates" (
    "id" TEXT NOT NULL,
    "fromCurrency" TEXT NOT NULL,
    "toCurrency" TEXT NOT NULL,
    "rate" DECIMAL(18,8) NOT NULL,
    "source" TEXT NOT NULL,
    "effectiveAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exchange_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resource_events" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "cloudAccountId" TEXT NOT NULL,
    "provider" "CloudProvider" NOT NULL,
    "resourceId" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "resourceName" TEXT,
    "region" TEXT,
    "eventType" "ResourceEventType" NOT NULL,
    "severity" "Severity" NOT NULL DEFAULT 'INFO',
    "title" TEXT NOT NULL,
    "description" TEXT,
    "before" JSONB,
    "after" JSONB,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recommendations" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "cloudAccountId" TEXT NOT NULL,
    "provider" "CloudProvider" NOT NULL,
    "resourceId" TEXT,
    "resourceType" TEXT,
    "category" "RecommendationCategory" NOT NULL,
    "severity" "Severity" NOT NULL DEFAULT 'INFO',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "estimatedSaving" DECIMAL(18,6),
    "status" "RecommendationStatus" NOT NULL DEFAULT 'OPEN',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "lastSeenAt" TIMESTAMP(3),
    "appliedAt" TIMESTAMP(3),
    "appliedBy" TEXT,
    "dismissedAt" TIMESTAMP(3),
    "dismissedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "anomalies" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "cloudAccountId" TEXT NOT NULL,
    "provider" "CloudProvider" NOT NULL,
    "resourceId" TEXT,
    "resourceType" TEXT,
    "severity" "Severity" NOT NULL,
    "status" "AnomalyStatus" NOT NULL DEFAULT 'ACTIVE',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "resolvedBy" TEXT,

    CONSTRAINT "anomalies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alert_rules" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "severity" "Severity" NOT NULL DEFAULT 'INFO',
    "condition" JSONB NOT NULL,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "alert_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alerts" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "cloudAccountId" TEXT,
    "provider" "CloudProvider",
    "alertRuleId" TEXT,
    "severity" "Severity" NOT NULL,
    "status" "AlertStatus" NOT NULL DEFAULT 'OPEN',
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "acknowledgedAt" TIMESTAMP(3),
    "acknowledgedBy" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolvedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_snapshots" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "cloudAccountId" TEXT NOT NULL,
    "syncJobId" TEXT NOT NULL,
    "status" "SnapshotStatus" NOT NULL,
    "errorMessage" TEXT,
    "resourcesFound" INTEGER NOT NULL DEFAULT 0,
    "resourcesAdded" INTEGER NOT NULL DEFAULT 0,
    "resourcesUpdated" INTEGER NOT NULL DEFAULT 0,
    "resourcesRemoved" INTEGER NOT NULL DEFAULT 0,
    "costRecordsImported" INTEGER NOT NULL DEFAULT 0,
    "budgetsImported" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sync_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "cloudAccountId" TEXT,
    "name" TEXT NOT NULL,
    "type" "ReportType" NOT NULL,
    "format" "ReportFormat" NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'PENDING',
    "filters" JSONB NOT NULL DEFAULT '{}',
    "storageUrl" TEXT,
    "errorMessage" TEXT,
    "generatedBy" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "cleanedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "exchange_rates_fromCurrency_toCurrency_idx" ON "exchange_rates"("fromCurrency", "toCurrency");

-- CreateIndex
CREATE INDEX "exchange_rates_effectiveAt_idx" ON "exchange_rates"("effectiveAt");

-- CreateIndex
CREATE UNIQUE INDEX "exchange_rates_fromCurrency_toCurrency_effectiveAt_key" ON "exchange_rates"("fromCurrency", "toCurrency", "effectiveAt");

-- CreateIndex
CREATE INDEX "resource_events_workspaceId_detectedAt_idx" ON "resource_events"("workspaceId", "detectedAt");

-- CreateIndex
CREATE INDEX "resource_events_cloudAccountId_resourceId_detectedAt_idx" ON "resource_events"("cloudAccountId", "resourceId", "detectedAt");

-- CreateIndex
CREATE INDEX "resource_events_eventType_detectedAt_idx" ON "resource_events"("eventType", "detectedAt");

-- CreateIndex
CREATE INDEX "resource_events_severity_detectedAt_idx" ON "resource_events"("severity", "detectedAt");

-- CreateIndex
CREATE INDEX "recommendations_workspaceId_status_idx" ON "recommendations"("workspaceId", "status");

-- CreateIndex
CREATE INDEX "recommendations_category_idx" ON "recommendations"("category");

-- CreateIndex
CREATE INDEX "recommendations_cloudAccountId_resourceId_category_idx" ON "recommendations"("cloudAccountId", "resourceId", "category");

-- CreateIndex
CREATE INDEX "anomalies_workspaceId_status_idx" ON "anomalies"("workspaceId", "status");

-- CreateIndex
CREATE INDEX "anomalies_cloudAccountId_detectedAt_idx" ON "anomalies"("cloudAccountId", "detectedAt");

-- CreateIndex
CREATE INDEX "anomalies_severity_idx" ON "anomalies"("severity");

-- CreateIndex
CREATE INDEX "alert_rules_workspaceId_idx" ON "alert_rules"("workspaceId");

-- CreateIndex
CREATE INDEX "alerts_workspaceId_status_idx" ON "alerts"("workspaceId", "status");

-- CreateIndex
CREATE INDEX "alerts_severity_idx" ON "alerts"("severity");

-- CreateIndex
CREATE INDEX "alerts_alertRuleId_idx" ON "alerts"("alertRuleId");

-- CreateIndex
CREATE INDEX "sync_snapshots_workspaceId_createdAt_idx" ON "sync_snapshots"("workspaceId", "createdAt");

-- CreateIndex
CREATE INDEX "sync_snapshots_cloudAccountId_createdAt_idx" ON "sync_snapshots"("cloudAccountId", "createdAt");

-- CreateIndex
CREATE INDEX "sync_snapshots_syncJobId_idx" ON "sync_snapshots"("syncJobId");

-- CreateIndex
CREATE INDEX "sync_snapshots_status_idx" ON "sync_snapshots"("status");

-- CreateIndex
CREATE INDEX "reports_workspaceId_idx" ON "reports"("workspaceId");

-- CreateIndex
CREATE INDEX "reports_cloudAccountId_idx" ON "reports"("cloudAccountId");

-- CreateIndex
CREATE INDEX "reports_status_idx" ON "reports"("status");

-- CreateIndex
CREATE INDEX "reports_type_idx" ON "reports"("type");

-- CreateIndex
CREATE INDEX "reports_createdAt_idx" ON "reports"("createdAt");

-- CreateIndex
CREATE INDEX "reports_expiresAt_cleanedAt_idx" ON "reports"("expiresAt", "cleanedAt");

-- CreateIndex
CREATE INDEX "budget_records_workspaceId_recordedAt_idx" ON "budget_records"("workspaceId", "recordedAt");

-- CreateIndex
CREATE INDEX "budget_records_provider_recordedAt_idx" ON "budget_records"("provider", "recordedAt");

-- CreateIndex
CREATE UNIQUE INDEX "budget_records_cloudAccountId_name_recordedAt_key" ON "budget_records"("cloudAccountId", "name", "recordedAt");

-- CreateIndex
CREATE INDEX "cost_records_workspaceId_periodStart_idx" ON "cost_records"("workspaceId", "periodStart");

-- CreateIndex
CREATE INDEX "cost_records_resourceId_periodStart_idx" ON "cost_records"("resourceId", "periodStart");

-- CreateIndex
CREATE INDEX "resource_records_workspaceId_lastSeenAt_idx" ON "resource_records"("workspaceId", "lastSeenAt");

-- CreateIndex
CREATE INDEX "resource_records_cloudAccountId_resourceId_isChanged_idx" ON "resource_records"("cloudAccountId", "resourceId", "isChanged");

-- CreateIndex
CREATE UNIQUE INDEX "resource_records_cloudAccountId_resourceId_recordedAt_key" ON "resource_records"("cloudAccountId", "resourceId", "recordedAt");

-- AddForeignKey
ALTER TABLE "cost_records" ADD CONSTRAINT "cost_records_exchangeRateId_fkey" FOREIGN KEY ("exchangeRateId") REFERENCES "exchange_rates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_alertRuleId_fkey" FOREIGN KEY ("alertRuleId") REFERENCES "alert_rules"("id") ON DELETE SET NULL ON UPDATE CASCADE;


----------------------------------------------------
-- CostRecord dedupe index
----------------------------------------------------

CREATE UNIQUE INDEX cost_records_dedupe_idx
ON cost_records (
  "cloudAccountId",
  COALESCE("resourceId", ''),
  service,
  region,
  "usageType",
  "periodStart",
  "periodEnd"
);


----------------------------------------------------
-- Recommendation dedupe index
----------------------------------------------------

CREATE UNIQUE INDEX recommendations_dedupe_idx
ON recommendations (
  "cloudAccountId",
  COALESCE("resourceId", ''),
  category,
  title
);
