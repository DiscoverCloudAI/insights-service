import {
  CreateResourceRecordInput,
  LatestResourceSnapshot,
  ResourceRecord,
  ResourceRecordFilters,
} from '../models/resource-record.model';

export interface IResourceRecordRepository {
  create(input: CreateResourceRecordInput): Promise<ResourceRecord>;

  bulkCreate(inputs: CreateResourceRecordInput[]): Promise<number>;

  findMany(
    filters: ResourceRecordFilters,
    limit?: number,
    offset?: number,
  ): Promise<ResourceRecord[]>;
  count(filters: ResourceRecordFilters): Promise<number>;

  findById(id: string): Promise<ResourceRecord | null>;

  // Latest snapshot per resource — most recent recordedAt per (cloudAccountId, resourceId)
  findLatest(filters: ResourceRecordFilters): Promise<LatestResourceSnapshot[]>;

  // Full history for a specific resource
  findHistory(
    cloudAccountId: string,
    resourceId: string,
    limit?: number,
  ): Promise<ResourceRecord[]>;

  // Mark resources as deleted that are no longer present in the provider sync
  markDeleted(cloudAccountId: string, resourceIds: string[], deletedAt: Date): Promise<number>;

  deleteByCloudAccount(cloudAccountId: string): Promise<number>;
}
