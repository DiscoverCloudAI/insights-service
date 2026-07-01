/**
 * @file prisma.mappers.ts
 * @description Prisma mapper functions for the insights-service.
 * Converts Prisma database entities into domain models.
 */

import {
  Alert,
  BudgetSnapshot,
  CostRecord,
  ExchangeRate,
  IngestionSnapshot,
  Recommendation,
  Report,
  ResourceEvent,
  ResourceRecord,
} from '@domain/models';

import {
  CostRecord as PCostRecord,
  ResourceRecord as PResourceRecord,
  ResourceEvent as PResourceEvent,
  BudgetSnapshot as PBudgetSnapshot,
  Recommendation as PRecommendation,
  Alert as PAlert,
  IngestionSnapshot as PIngestionSnapshot,
  Report as PReport,
  ExchangeRate as PExchangeRate,
} from '@prisma/client';

import {
  AlertStatus,
  BudgetPeriod,
  BudgetStatus,
  CloudProvider,
  RecommendationCategory,
  RecommendationStatus,
  ReportFormat,
  ReportStatus,
  ReportType,
  ResourceEventType,
  Severity,
} from '@discover-cloud/shared';

const toJson = (v: unknown): Record<string, unknown> => (v ?? {}) as Record<string, unknown>;

/**
 * @description Converts a Prisma model into a Domain CostRecord entity.
 * @param r - The source Prisma entity.
 * @returns The mapped CostRecord.
 */
export const mapCostRecord = (r: PCostRecord): CostRecord => {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    cloudAccountId: r.cloudAccountId,
    provider: r.provider as CloudProvider,
    service: r.service,
    region: r.region,
    usageType: r.usageType,
    resourceId: r.resourceId ?? null,
    amount: Number(r.amount),
    currency: r.currency,
    tags: toJson(r.tags) as Record<string, string>,
    periodStart: r.periodStart,
    periodEnd: r.periodEnd,
    recordedAt: r.recordedAt,
  };
};

/**
 * @description Converts a Prisma model into a Domain ResourceRecord entity.
 * @param r - The source Prisma entity.
 * @returns The mapped ResourceRecord.
 */
export const mapResourceRecord = (r: PResourceRecord): ResourceRecord => {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    cloudAccountId: r.cloudAccountId,
    provider: r.provider as CloudProvider,
    resourceId: r.resourceId,
    resourceType: r.resourceType,
    region: r.region,
    name: r.name ?? null,
    status: r.status,
    tags: toJson(r.tags) as Record<string, string>,
    metadata: toJson(r.metadata),
    firstSeenAt: r.firstSeenAt,
    lastSeenAt: r.lastSeenAt,
    deletedAt: r.deletedAt ?? null,
    isChanged: r.isChanged,
    recordedAt: r.recordedAt,
  };
};

/**
 * @description Converts a Prisma model into a Domain ResourceEvent entity.
 * @param r - The source Prisma entity.
 * @returns The mapped ResourceEvent.
 */
export const mapResourceEvent = (r: PResourceEvent): ResourceEvent => {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    cloudAccountId: r.cloudAccountId,
    provider: r.provider as CloudProvider,
    resourceId: r.resourceId,
    resourceType: r.resourceType,
    eventType: r.eventType as ResourceEventType,
    severity: r.severity as Severity,
    title: r.title,
    description: r.description ?? null,
    before: r.before ? toJson(r.before) : null,
    after: r.after ? toJson(r.after) : null,
    metadata: toJson(r.metadata),
    occurredAt: r.occurredAt,
    detectedAt: r.detectedAt,
  };
};

/**
 * @description Converts a Prisma model into a Domain BudgetSnapshot entity.
 * @param r - The source Prisma entity.
 * @returns The mapped BudgetSnapshot.
 */
export const mapBudgetSnapshot = (r: PBudgetSnapshot): BudgetSnapshot => {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    cloudAccountId: r.cloudAccountId,
    provider: r.provider as CloudProvider,
    name: r.name,
    limitAmount: Number(r.limitAmount),
    actualSpend: Number(r.actualSpend),
    forecastSpend: Number(r.forecastSpend),
    currency: r.currency,
    period: r.period as BudgetPeriod,
    status: r.status as BudgetStatus,
    recordedAt: r.recordedAt,
  };
};

/**
 * @description Converts a Prisma model into a Domain Recommendation entity.
 * @param r - The source Prisma entity.
 * @returns The mapped Recommendation.
 */
export const mapRecommendation = (r: PRecommendation): Recommendation => {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    cloudAccountId: r.cloudAccountId,
    provider: r.provider as CloudProvider,
    resourceId: r.resourceId ?? null,
    resourceType: r.resourceType ?? null,
    category: r.category as RecommendationCategory,
    severity: r.severity as Severity,
    title: r.title,
    description: r.description,
    estimatedSaving: r.estimatedSaving !== null ? Number(r.estimatedSaving) : null,
    estimatedSavingCurrency: r.estimatedSavingCurrency,
    status: r.status as RecommendationStatus,
    metadata: toJson(r.metadata),
    appliedAt: r.appliedAt ?? null,
    appliedBy: r.appliedBy ?? null,
    dismissedAt: r.dismissedAt ?? null,
    dismissedBy: r.dismissedBy ?? null,
    expiresAt: r.expiresAt ?? null,
    staleAt: r.staleAt ?? null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
};

/**
 * @description Converts a Prisma model into a Domain Alert entity.
 * @param r - The source Prisma entity.
 * @returns The mapped Alert.
 */
export const mapAlert = (r: PAlert): Alert => {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    cloudAccountId: r.cloudAccountId ?? null,
    provider: (r.provider as CloudProvider) ?? null,
    alertRuleId: r.alertRuleId ?? null,
    resourceId: r.resourceId ?? null,
    resourceType: r.resourceType ?? null,
    severity: r.severity as Severity,
    status: r.status as AlertStatus,
    title: r.title,
    message: r.message,
    metadata: toJson(r.metadata),
    acknowledgedAt: r.acknowledgedAt ?? null,
    acknowledgedBy: r.acknowledgedBy ?? null,
    resolvedAt: r.resolvedAt ?? null,
    resolvedBy: r.resolvedBy ?? null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
};

/**
 * @description Converts a Prisma model into a Domain IngestionSnapshot entity.
 * @param r - The source Prisma entity.
 * @returns The mapped IngestionSnapshot.
 */
export const mapIngestionSnapshot = (r: PIngestionSnapshot): IngestionSnapshot => {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    cloudAccountId: r.cloudAccountId,
    syncJobId: r.syncJobId,
    resourcesFound: r.resourcesFound,
    resourcesAdded: r.resourcesAdded,
    resourcesUpdated: r.resourcesUpdated,
    resourcesRemoved: r.resourcesRemoved,
    costRecordsImported: r.costRecordsImported,
    budgetsImported: r.budgetsImported,
    durationMs: r.durationMs ?? null,
    createdAt: r.createdAt,
  };
};

/**
 * @description Converts a Prisma model into a Domain Report entity.
 * @param r - The source Prisma entity.
 * @returns The mapped Report.
 */
export const mapReport = (r: PReport): Report => {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    cloudAccountId: r.cloudAccountId ?? null,
    name: r.name,
    type: r.type as ReportType,
    format: r.format as ReportFormat,
    status: r.status as ReportStatus,
    filters: toJson(r.filters),
    storageUrl: r.storageUrl ?? null,
    fileSizeBytes: r.fileSizeBytes ? BigInt(r.fileSizeBytes) : null,
    mimeType: r.mimeType ?? null,
    errorMessage: r.errorMessage ?? null,
    generatedBy: r.generatedBy,
    generatedAt: r.generatedAt ?? null,
    expiresAt: r.expiresAt ?? null,
    cleanedAt: r.cleanedAt ?? null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
};

/**
 * @description Converts a Prisma model into a Domain ExchangeRate entity.
 * @param r - The source Prisma entity.
 * @returns The mapped ExchangeRate.
 */
export const mapExchangeRate = (r: PExchangeRate): ExchangeRate => {
  return {
    id: r.id,
    fromCurrency: r.fromCurrency,
    toCurrency: r.toCurrency,
    rate: Number(r.rate),
    source: r.source,
    effectiveDate: r.effectiveDate,
    createdAt: r.createdAt,
  };
};
