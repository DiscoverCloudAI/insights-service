/**
 * @file report.model.ts
 * @description Domain models for generated insight reports.
 */

import { ReportFormat, ReportStatus, ReportType } from '@discover-cloud/shared';

/**
 * Metadata record for a requested, processing, or completed system report.
 */
export interface Report {
  id: string;
  workspaceId: string;
  cloudAccountId: string | null;
  name: string;
  type: ReportType;
  format: ReportFormat;
  status: ReportStatus;
  filters: Record<string, unknown>;
  storageUrl: string | null;
  fileSizeBytes: bigint | null;
  mimeType: string | null;
  errorMessage: string | null;
  generatedBy: string;
  generatedAt: Date | null;
  expiresAt: Date | null;
  cleanedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Payload to request the generation of a new report.
 */
export interface CreateReportInput {
  workspaceId: string;
  cloudAccountId?: string;
  name: string;
  type: ReportType;
  format: ReportFormat;
  filters?: Record<string, unknown>;
  generatedBy: string;
  expiresAt?: Date;
}

/**
 * Payload to update the completion status or file location of a report.
 */
export interface UpdateReportInput {
  status?: ReportStatus;
  storageUrl?: string;
  fileSizeBytes?: bigint;
  mimeType?: string;
  errorMessage?: string;
  generatedAt?: Date;
  cleanedAt?: Date;
}

/**
 * Filter criteria for querying available reports.
 */
export interface ReportFilters {
  workspaceId: string;
  cloudAccountId?: string;
  type?: ReportType;
  status?: ReportStatus;
  format?: ReportFormat;
}
