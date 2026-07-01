/**
 * @file ingestion-snapshot.service.ts
 * @description Application service for per-sync-run ingestion analytics.
 */

import { CreateIngestionSnapshotInput } from '@domain/models/ingestion-snapshot.model';
import { IngestionSnapshotsQuery } from '@api/schemas';
import { IUnitOfWork } from '@domain/unit-of-work';
import { IngestionSnapshotDto } from '@discover-cloud/shared';
import { toIngestionSnapshotDto } from '../mappers/dto.mappers';

/**
 * Application service capturing telemetry and operational metrics
 * generated during scheduled cloud data synchronization runs.
 */
export class IngestionSnapshotService {
  constructor(private readonly uow: IUnitOfWork) {}

  /**
   * Persists a discrete analytical snapshot detailing the performance, duration,
   * and yield of a single cloud account synchronization event.
   *
   * @param input - The structured telemetry payload harvested from the ingestion worker.
   * @returns The newly persisted and mapped ingestion snapshot.
   */
  public async create(input: CreateIngestionSnapshotInput): Promise<IngestionSnapshotDto> {
    const snapshot = await this.uow.transaction(async () => {
      return this.uow.repositories.ingestionSnapshots.create(input);
    });

    return toIngestionSnapshotDto(snapshot);
  }

  /**
   * Retrieves a sequential history of ingestion snapshots across a workspace or cloud account.
   *
   * @param query - The query constraints including limit, workspaceId, or cloudAccountId.
   * @returns An array of mapped ingestion snapshot data objects.
   */
  public async list(query: IngestionSnapshotsQuery): Promise<IngestionSnapshotDto[]> {
    const { workspaceId, cloudAccountId, limit = 20 } = query;
    let rows;

    if (workspaceId) {
      rows = await this.uow.repositories.ingestionSnapshots.findByWorkspace(workspaceId, limit);
    } else if (cloudAccountId) {
      rows = await this.uow.repositories.ingestionSnapshots.findByCloudAccount(
        cloudAccountId,
        limit,
      );
    } else {
      throw new Error('Either workspaceId or cloudAccountId is required.');
    }

    return rows.map(toIngestionSnapshotDto);
  }
}
