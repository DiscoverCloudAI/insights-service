-- CreateEnum
CREATE TYPE "CloudProvider" AS ENUM ('AWS', 'GCP', 'AZURE');

-- CreateTable
CREATE TABLE "cost_records" (
    "id" TEXT NOT NULL,
    "cloudAccountId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" "CloudProvider" NOT NULL,
    "service" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "usageType" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cost_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resource_records" (
    "id" TEXT NOT NULL,
    "cloudAccountId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" "CloudProvider" NOT NULL,
    "resourceType" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "name" TEXT,
    "status" TEXT NOT NULL,
    "tags" JSONB NOT NULL DEFAULT '{}',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budget_records" (
    "id" TEXT NOT NULL,
    "cloudAccountId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "limitAmount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "actualSpend" DOUBLE PRECISION NOT NULL,
    "forecastSpend" DOUBLE PRECISION NOT NULL,
    "period" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "budget_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cost_records_cloudAccountId_periodStart_idx" ON "cost_records"("cloudAccountId", "periodStart");

-- CreateIndex
CREATE INDEX "cost_records_userId_periodStart_idx" ON "cost_records"("userId", "periodStart");

-- CreateIndex
CREATE INDEX "cost_records_provider_periodStart_idx" ON "cost_records"("provider", "periodStart");

-- CreateIndex
CREATE INDEX "cost_records_service_periodStart_idx" ON "cost_records"("service", "periodStart");

-- CreateIndex
CREATE INDEX "resource_records_cloudAccountId_recordedAt_idx" ON "resource_records"("cloudAccountId", "recordedAt");

-- CreateIndex
CREATE INDEX "resource_records_userId_recordedAt_idx" ON "resource_records"("userId", "recordedAt");

-- CreateIndex
CREATE INDEX "resource_records_resourceType_recordedAt_idx" ON "resource_records"("resourceType", "recordedAt");

-- CreateIndex
CREATE INDEX "budget_records_cloudAccountId_recordedAt_idx" ON "budget_records"("cloudAccountId", "recordedAt");

-- CreateIndex
CREATE INDEX "budget_records_userId_recordedAt_idx" ON "budget_records"("userId", "recordedAt");

-- CreateIndex
CREATE UNIQUE INDEX "budget_records_cloudAccountId_name_key" ON "budget_records"("cloudAccountId", "name");
