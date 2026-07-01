/**
 * @file cost-record.model.ts
 * @description Domain models for cloud cost records.
 */

import { CloudProvider } from '@discover-cloud/shared';

/**
 * Core entity representing a highly-granular line item of cloud spend.
 */
export interface CostRecord {
  id: string;
  workspaceId: string;
  cloudAccountId: string;
  provider: CloudProvider;
  service: string;
  region: string;
  usageType: string;
  resourceId: string | null;
  amount: number;
  currency: string;
  tags: Record<string, string>;
  periodStart: Date;
  periodEnd: Date;
  recordedAt: Date;
}

/**
 * Payload to persist an ingested cost record.
 */
export interface CreateCostRecordInput {
  workspaceId: string;
  cloudAccountId: string;
  provider: CloudProvider;
  service: string;
  region: string;
  usageType: string;
  resourceId?: string;
  amount: number;
  currency?: string;
  tags?: Record<string, string>;
  periodStart: Date;
  periodEnd: Date;
}

/**
 * Query criteria for fetching filtered cost records.
 */
export interface CostRecordFilters {
  workspaceId: string;
  cloudAccountId?: string;
  provider?: CloudProvider;
  service?: string;
  region?: string;
  resourceId?: string;
  periodStart?: Date;
  periodEnd?: Date;
}

/**
 * Aggregate projection summarizing cost distribution.
 */
export interface CostSummary {
  totalAmount: number;
  currency: string;
  byService: Record<string, number>;
  byRegion: Record<string, number>;
  byProvider: Record<CloudProvider, number>;
}
