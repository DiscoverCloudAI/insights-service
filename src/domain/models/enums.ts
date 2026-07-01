/**
 * @file enums.ts
 * @description Shared enumerations for the insights domain.
 */

/** Supported cloud providers. */
export enum CloudProvider {
  AWS = 'AWS',
  GCP = 'GCP',
  AZURE = 'AZURE',
}

/** Standard severity classifications for alerts, events, and recommendations. */
export enum Severity {
  INFO = 'INFO',
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

/** Categories of structural changes on cloud resources. */
export enum ResourceEventType {
  CREATED = 'CREATED',
  UPDATED = 'UPDATED',
  DELETED = 'DELETED',
  STATUS_CHANGED = 'STATUS_CHANGED',
  CONFIG_CHANGED = 'CONFIG_CHANGED',
  SECURITY_CHANGED = 'SECURITY_CHANGED',
  COST_CHANGED = 'COST_CHANGED',
}

/** Broad classifications of insight recommendations. */
export enum RecommendationCategory {
  COST = 'COST',
  SECURITY = 'SECURITY',
  PERFORMANCE = 'PERFORMANCE',
  RELIABILITY = 'RELIABILITY',
}

/** Lifecycle state of a recommendation. */
export enum RecommendationStatus {
  OPEN = 'OPEN',
  APPLIED = 'APPLIED',
  DISMISSED = 'DISMISSED',
}

/** Lifecycle state of a system alert. */
export enum AlertStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
}

/** Temporal boundaries for budget evaluation. */
export enum BudgetPeriod {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
  ANNUAL = 'ANNUAL',
}

/** The health status of a budget against its limit. */
export enum BudgetStatus {
  OK = 'OK',
  WARNING = 'WARNING',
  EXCEEDED = 'EXCEEDED',
}

/** Varieties of generated insight reports. */
export enum ReportType {
  COST = 'COST',
  RESOURCE = 'RESOURCE',
  SECURITY = 'SECURITY',
  COMPLIANCE = 'COMPLIANCE',
  EXECUTIVE = 'EXECUTIVE',
}

/** Execution state of a requested report. */
export enum ReportStatus {
  PENDING = 'PENDING',
  GENERATING = 'GENERATING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

/** Document delivery formats for reports. */
export enum ReportFormat {
  PDF = 'PDF',
  CSV = 'CSV',
  EXCEL = 'EXCEL',
}
