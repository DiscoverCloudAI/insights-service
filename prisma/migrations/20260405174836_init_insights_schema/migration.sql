/*
  Warnings:

  - A unique constraint covering the columns `[cloudAccountId,resourceId]` on the table `resource_records` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE INDEX "resource_records_provider_recordedAt_idx" ON "resource_records"("provider", "recordedAt");

-- CreateIndex
CREATE UNIQUE INDEX "resource_records_cloudAccountId_resourceId_key" ON "resource_records"("cloudAccountId", "resourceId");
