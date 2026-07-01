import {
  CreateIngestionSnapshotInput,
  IngestionSnapshot,
} from '../models/ingestion-snapshot.model';

export interface IIngestionSnapshotRepository {
  create(input: CreateIngestionSnapshotInput): Promise<IngestionSnapshot>;

  findById(id: string): Promise<IngestionSnapshot | null>;

  findBySyncJob(syncJobId: string): Promise<IngestionSnapshot | null>;

  findByCloudAccount(cloudAccountId: string, limit?: number): Promise<IngestionSnapshot[]>;

  findByWorkspace(workspaceId: string, limit?: number): Promise<IngestionSnapshot[]>;

  deleteByCloudAccount(cloudAccountId: string): Promise<number>;
}
