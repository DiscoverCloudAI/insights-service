/**
 * @file dto.mappers.ts
 * @description DTO mapper functions for insights-service.
 * Converts domain entities into transport-safe DTOs (Date -> ISO string, etc).
 */

import {
  Alert,
  BudgetSnapshot,
  CostRecord,
  ExchangeRate,
  IngestionSnapshot,
  LatestResourceSnapshot,
  Recommendation,
  Report,
  ResourceEvent,
  ResourceRecord,
} from '@domain/models';
import {
  toIso,
  toIsoOrNull,
  CostRecordDto,
  ResourceRecordDto,
  ResourceEventDto,
  BudgetRecordDto,
  RecommendationDto,
  AlertDto,
  ReportDto,
  ExchangeRateDto,
  IngestionSnapshotDto,
  LatestResourceSnapshotDto,
} from '@discover-cloud/shared';

/**
 * @description Converts a domain model into a transport-safe CostRecordDto.
 * @param record - The source CostRecord entity.
 * @returns The mapped CostRecordDto.
 */
export const toCostRecordDto = (record: CostRecord): CostRecordDto => {
  return {
    id: record.id,
    cloudAccountId: record.cloudAccountId,
    workspaceId: record.workspaceId,
    provider: record.provider,
    service: record.service,
    region: record.region,
    amount: record.amount,
    currency: record.currency,
    usageType: record.usageType,
    periodStart: toIso(record.periodStart),
    periodEnd: toIso(record.periodEnd),
    recordedAt: toIso(record.recordedAt),
  };
};

/**
 * @description Converts a domain model into a transport-safe ResourceRecordDto.
 * @param record - The source ResourceRecord entity.
 * @returns The mapped ResourceRecordDto.
 */
export const toResourceRecordDto = (record: ResourceRecord): ResourceRecordDto => {
  return {
    id: record.id,
    cloudAccountId: record.cloudAccountId,
    workspaceId: record.workspaceId,
    provider: record.provider,
    resourceType: record.resourceType,
    resourceId: record.resourceId,
    region: record.region,
    name: record.name,
    status: record.status,
    tags: record.tags,
    metadata: record.metadata,
    recordedAt: toIso(record.recordedAt),
  };
};

/**
 * @description Converts a LatestResourceSnapshot into a transport-safe LatestResourceSnapshotDto.
 * LatestResourceSnapshot has no `id` / `workspaceId` (it's a raw aggregate row from findLatest),
 * so it maps to a slightly different shape than ResourceRecordDto.
 * @param snapshot - The source LatestResourceSnapshot entity.
 * @returns The mapped LatestResourceSnapshotDto.
 */
export const toLatestResourceSnapshotDto = (
  snapshot: LatestResourceSnapshot,
): LatestResourceSnapshotDto => {
  return {
    resourceId: snapshot.resourceId,
    resourceType: snapshot.resourceType,
    cloudAccountId: snapshot.cloudAccountId,
    provider: snapshot.provider,
    region: snapshot.region,
    name: snapshot.name,
    status: snapshot.status,
    tags: snapshot.tags,
    metadata: snapshot.metadata,
    firstSeenAt: toIso(snapshot.firstSeenAt),
    lastSeenAt: toIso(snapshot.lastSeenAt),
    deletedAt: toIsoOrNull(snapshot.deletedAt),
  };
};

/**
 * @description Converts a domain model into a transport-safe ResourceEventDto.
 * @param event - The source ResourceEvent entity.
 * @returns The mapped ResourceEventDto.
 */
export const toResourceEventDto = (event: ResourceEvent): ResourceEventDto => {
  return {
    id: event.id,
    workspaceId: event.workspaceId,
    cloudAccountId: event.cloudAccountId,
    provider: event.provider,
    resourceId: event.resourceId,
    resourceType: event.resourceType,
    eventType: event.eventType,
    severity: event.severity,
    title: event.title,
    description: event.description,
    before: event.before,
    after: event.after,
    metadata: event.metadata,
    occurredAt: toIso(event.occurredAt),
    detectedAt: toIso(event.detectedAt),
  };
};

/**
 * @description Converts a domain model into a transport-safe BudgetRecordDto.
 * @param snapshot - The source BudgetSnapshot entity.
 * @returns The mapped BudgetRecordDto.
 */
export const toBudgetRecordDto = (snapshot: BudgetSnapshot): BudgetRecordDto => {
  const utilizationPct =
    snapshot.limitAmount > 0 ? (snapshot.actualSpend / snapshot.limitAmount) * 100 : 0;

  return {
    id: snapshot.id,
    cloudAccountId: snapshot.cloudAccountId,
    workspaceId: snapshot.workspaceId,
    name: snapshot.name,
    limitAmount: snapshot.limitAmount,
    currency: snapshot.currency,
    actualSpend: snapshot.actualSpend,
    forecastSpend: snapshot.forecastSpend,
    period: snapshot.period,
    utilizationPct,
    isOverBudget: snapshot.actualSpend > snapshot.limitAmount,
    isForecastOver: snapshot.forecastSpend > snapshot.limitAmount,
    recordedAt: toIso(snapshot.recordedAt),
  };
};

/**
 * @description Converts a domain model into a transport-safe RecommendationDto.
 * @param rec - The source Recommendation entity.
 * @returns The mapped RecommendationDto.
 */
export const toRecommendationDto = (rec: Recommendation): RecommendationDto => {
  return {
    id: rec.id,
    workspaceId: rec.workspaceId,
    cloudAccountId: rec.cloudAccountId,
    provider: rec.provider,
    resourceId: rec.resourceId,
    resourceType: rec.resourceType,
    category: rec.category,
    severity: rec.severity,
    title: rec.title,
    description: rec.description,
    estimatedSaving: rec.estimatedSaving,
    estimatedSavingCurrency: rec.estimatedSavingCurrency,
    status: rec.status,
    metadata: rec.metadata,
    appliedAt: toIsoOrNull(rec.appliedAt),
    appliedBy: rec.appliedBy,
    dismissedAt: toIsoOrNull(rec.dismissedAt),
    dismissedBy: rec.dismissedBy,
    expiresAt: toIsoOrNull(rec.expiresAt),
    staleAt: toIsoOrNull(rec.staleAt),
    createdAt: toIso(rec.createdAt),
    updatedAt: toIso(rec.updatedAt),
  };
};

/**
 * @description Converts a domain model into a transport-safe AlertDto.
 * @param alert - The source Alert entity.
 * @returns The mapped AlertDto.
 */
export const toAlertDto = (alert: Alert): AlertDto => {
  return {
    id: alert.id,
    workspaceId: alert.workspaceId,
    cloudAccountId: alert.cloudAccountId,
    provider: alert.provider,
    alertRuleId: alert.alertRuleId,
    resourceId: alert.resourceId,
    resourceType: alert.resourceType,
    severity: alert.severity,
    status: alert.status,
    title: alert.title,
    message: alert.message,
    metadata: alert.metadata,
    acknowledgedAt: toIsoOrNull(alert.acknowledgedAt),
    acknowledgedBy: alert.acknowledgedBy,
    resolvedAt: toIsoOrNull(alert.resolvedAt),
    resolvedBy: alert.resolvedBy,
    createdAt: toIso(alert.createdAt),
    updatedAt: toIso(alert.updatedAt),
  };
};

/**
 * @description Converts a domain model into a transport-safe ReportDto.
 * @param report - The source Report entity.
 * @returns The mapped ReportDto.
 */
export const toReportDto = (report: Report): ReportDto => {
  return {
    id: report.id,
    workspaceId: report.workspaceId,
    cloudAccountId: report.cloudAccountId,
    name: report.name,
    type: report.type,
    format: report.format,
    status: report.status,
    filters: report.filters,
    storageUrl: report.storageUrl,
    fileSizeBytes: report.fileSizeBytes !== null ? report.fileSizeBytes.toString() : null,
    mimeType: report.mimeType,
    errorMessage: report.errorMessage,
    generatedBy: report.generatedBy,
    generatedAt: toIsoOrNull(report.generatedAt),
    expiresAt: toIsoOrNull(report.expiresAt),
    cleanedAt: toIsoOrNull(report.cleanedAt),
    createdAt: toIso(report.createdAt),
    updatedAt: toIso(report.updatedAt),
  };
};

/**
 * @description Converts a domain model into a transport-safe ExchangeRateDto.
 * @param rate - The source ExchangeRate entity.
 * @returns The mapped ExchangeRateDto.
 */
export const toExchangeRateDto = (rate: ExchangeRate): ExchangeRateDto => {
  return {
    id: rate.id,
    fromCurrency: rate.fromCurrency,
    toCurrency: rate.toCurrency,
    rate: rate.rate,
    source: rate.source,
    effectiveDate: toIso(rate.effectiveDate),
    createdAt: toIso(rate.createdAt),
  };
};

/**
 * @description Converts a domain model into a transport-safe IngestionSnapshotDto.
 * @param snapshot - The source IngestionSnapshot entity.
 * @returns The mapped IngestionSnapshotDto.
 */
export const toIngestionSnapshotDto = (snapshot: IngestionSnapshot): IngestionSnapshotDto => {
  return {
    id: snapshot.id,
    workspaceId: snapshot.workspaceId,
    cloudAccountId: snapshot.cloudAccountId,
    syncJobId: snapshot.syncJobId,
    resourcesFound: snapshot.resourcesFound,
    resourcesAdded: snapshot.resourcesAdded,
    resourcesUpdated: snapshot.resourcesUpdated,
    resourcesRemoved: snapshot.resourcesRemoved,
    costRecordsImported: snapshot.costRecordsImported,
    budgetsImported: snapshot.budgetsImported,
    durationMs: snapshot.durationMs,
    createdAt: toIso(snapshot.createdAt),
  };
};
