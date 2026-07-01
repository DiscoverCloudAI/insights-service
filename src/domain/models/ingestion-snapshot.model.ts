/**
 * @file ingestion-snapshot.model.ts
 * @description Domain models for ingestion snapshot tracking.
 */

/**
 * Audit record detailing the outcome and metrics of a single cloud synchronization job.
 */
export interface IngestionSnapshot {
  id: string;
  workspaceId: string;
  cloudAccountId: string;
  syncJobId: string;
  resourcesFound: number;
  resourcesAdded: number;
  resourcesUpdated: number;
  resourcesRemoved: number;
  costRecordsImported: number;
  budgetsImported: number;
  durationMs: number | null;
  createdAt: Date;
}

/**
 * Payload to persist the metrics gathered during a sync execution.
 */
export interface CreateIngestionSnapshotInput {
  workspaceId: string;
  cloudAccountId: string;
  syncJobId: string;
  resourcesFound?: number;
  resourcesAdded?: number;
  resourcesUpdated?: number;
  resourcesRemoved?: number;
  costRecordsImported?: number;
  budgetsImported?: number;
  durationMs?: number;
}
