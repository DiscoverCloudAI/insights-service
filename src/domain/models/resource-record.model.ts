/**
 * @file resource-record.model.ts
 * @description Domain models for cloud resource records.
 */

import { CloudProvider } from '@discover-cloud/shared';

/**
 * Snapshot representation of a cloud resource's configuration at a specific point in time.
 */
export interface ResourceRecord {
  id: string;
  workspaceId: string;
  cloudAccountId: string;
  provider: CloudProvider;
  resourceId: string;
  resourceType: string;
  region: string;
  name: string | null;
  status: string;
  tags: Record<string, string>;
  metadata: Record<string, unknown>;
  firstSeenAt: Date;
  lastSeenAt: Date;
  deletedAt: Date | null;
  isChanged: boolean;
  recordedAt: Date;
}

/**
 * Payload to ingest a resource snapshot during a sync execution.
 */
export interface CreateResourceRecordInput {
  workspaceId: string;
  cloudAccountId: string;
  provider: CloudProvider;
  resourceId: string;
  resourceType: string;
  region: string;
  name?: string;
  status: string;
  tags?: Record<string, string>;
  metadata?: Record<string, unknown>;
  firstSeenAt: Date;
  lastSeenAt: Date;
  deletedAt?: Date;
  isChanged?: boolean;
}

/**
 * Filter criteria for resolving resource snapshots.
 */
export interface ResourceRecordFilters {
  workspaceId: string;
  cloudAccountId?: string;
  provider?: CloudProvider;
  resourceType?: string;
  resourceId?: string;
  isChanged?: boolean;
  includeDeleted?: boolean;
}

/**
 * Aggregated projection representing the most current known state of a cloud resource.
 */
export interface LatestResourceSnapshot {
  resourceId: string;
  resourceType: string;
  cloudAccountId: string;
  provider: CloudProvider;
  region: string;
  name: string | null;
  status: string;
  tags: Record<string, string>;
  metadata: Record<string, unknown>;
  firstSeenAt: Date;
  lastSeenAt: Date;
  deletedAt: Date | null;
}
