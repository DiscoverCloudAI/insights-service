/**
 * @file resource-event.model.ts
 * @description Domain models for individual cloud resource events.
 */

import { CloudProvider, ResourceEventType, Severity } from '@discover-cloud/shared';

/**
 * Immutable log of a specific configuration, security, or lifecycle event on a cloud resource.
 */
export interface ResourceEvent {
  id: string;
  workspaceId: string;
  cloudAccountId: string;
  provider: CloudProvider;
  resourceId: string;
  resourceType: string;
  eventType: ResourceEventType;
  severity: Severity;
  title: string;
  description: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  metadata: Record<string, unknown>;
  occurredAt: Date;
  detectedAt: Date;
}

/**
 * Payload to ingest a new resource event detected by a cloud sync job.
 */
export interface CreateResourceEventInput {
  workspaceId: string;
  cloudAccountId: string;
  provider: CloudProvider;
  resourceId: string;
  resourceType: string;
  eventType: ResourceEventType;
  severity?: Severity;
  title: string;
  description?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  occurredAt: Date;
}

/**
 * Filter criteria for querying historical resource events.
 */
export interface ResourceEventFilters {
  workspaceId: string;
  cloudAccountId?: string;
  resourceId?: string;
  resourceType?: string;
  eventType?: ResourceEventType;
  severity?: Severity;
  from?: Date;
  to?: Date;
}
