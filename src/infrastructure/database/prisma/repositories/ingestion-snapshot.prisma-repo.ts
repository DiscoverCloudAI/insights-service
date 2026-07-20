/**
 * @file ingestion-snapshot.prisma-repo.ts
 * @description Prisma implementation of the IngestionSnapshotRepository.
 */

import { CreateIngestionSnapshotInput, IngestionSnapshot } from '@domain/models';
import { IIngestionSnapshotRepository } from '@domain/repositories';
import prisma, { PrismaDbClient } from '../prisma-client';
import { withTranslatedPrismaError } from '../prisma-error-utils';
import { mapIngestionSnapshot } from '../prisma.mappers';

/**
 * Prisma database repository implementation for Ingestion Snapshots.
 * Manages the immutable audit trail detailing the exact volume of resources,
 * costs, and budgets processed during a single background synchronization run.
 */
export class IngestionSnapshotPrismaRepository implements IIngestionSnapshotRepository {
  constructor(private readonly db: PrismaDbClient = prisma) {}

  // ─── Write Operations ────────────────────────────────────────────────────────

  /**
   * Records a new ingestion snapshot documenting the telemetry of a completed sync job.
   *
   * @param input - The payload detailing the total resources added, updated, or removed.
   * @returns The fully instantiated IngestionSnapshot domain entity.
   */
  public create = async (input: CreateIngestionSnapshotInput): Promise<IngestionSnapshot> => {
    const record = await withTranslatedPrismaError('IngestionSnapshot', async () => {
      return this.db.ingestionSnapshot.create({
        data: {
          cloudAccountId: input.cloudAccountId,
          syncJobId: input.syncJobId,
          resourcesFound: input.resourcesFound ?? 0,
          resourcesAdded: input.resourcesAdded ?? 0,
          resourcesUpdated: input.resourcesUpdated ?? 0,
          resourcesRemoved: input.resourcesRemoved ?? 0,
          costRecordsImported: input.costRecordsImported ?? 0,
          budgetsImported: input.budgetsImported ?? 0,
          durationMs: input.durationMs,
        },
      });
    });

    return mapIngestionSnapshot(record);
  };

  /**
   * Irreversibly purges all ingestion snapshots bound to a specific cloud account.
   *
   * @param cloudAccountId - The targeted cloud account ID.
   * @returns The total number of snapshots deleted.
   */
  public deleteByCloudAccount = async (cloudAccountId: string): Promise<number> => {
    const result = await withTranslatedPrismaError('IngestionSnapshot', async () => {
      return this.db.ingestionSnapshot.deleteMany({
        where: { cloudAccountId },
      });
    });

    return result.count;
  };

  // ─── Read Operations ─────────────────────────────────────────────────────────

  /**
   * Retrieves an ingestion snapshot strictly by its internal database ID.
   *
   * @param id - The unique internal identifier.
   * @returns The resolved IngestionSnapshot entity, or null if undiscovered.
   */
  public findById = async (id: string): Promise<IngestionSnapshot | null> => {
    const record = await this.db.ingestionSnapshot.findUnique({
      where: { id },
    });

    if (record) {
      return mapIngestionSnapshot(record);
    }

    return null;
  };

  /**
   * Retrieves the specific ingestion snapshot tied to a single sync job execution.
   *
   * @param syncJobId - The unique ID of the parent sync job.
   * @returns The matching IngestionSnapshot entity, or null.
   */
  public findBySyncJob = async (syncJobId: string): Promise<IngestionSnapshot | null> => {
    const record = await this.db.ingestionSnapshot.findFirst({
      where: { syncJobId },
      orderBy: { createdAt: 'desc' },
    });

    if (record) {
      return mapIngestionSnapshot(record);
    }

    return null;
  };

  /**
   * Retrieves a paginated history of ingestion snapshots specifically constrained
   * to a single linked cloud account.
   *
   * @param cloudAccountId - The targeted cloud account ID.
   * @param limit - Maximum numerical boundary for records returned.
   * @returns A mapped array of recent IngestionSnapshot entities.
   */
  public findByCloudAccount = async (
    cloudAccountId: string,
    limit = 20,
  ): Promise<IngestionSnapshot[]> => {
    const records = await this.db.ingestionSnapshot.findMany({
      where: { cloudAccountId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return records.map((record) => {
      return mapIngestionSnapshot(record);
    });
  };

  /**
   * Retrieves a broader paginated history of ingestion snapshots across multiple cloud accounts.
   *
   * @param cloudAccountIds - The target cloud account IDs.
   * @param limit - Maximum numerical boundary for records returned.
   * @returns A mapped array of recent IngestionSnapshot entities.
   */
  public findByCloudAccounts = async (
    cloudAccountIds: string[],
    limit = 20,
  ): Promise<IngestionSnapshot[]> => {
    const records = await this.db.ingestionSnapshot.findMany({
      where: { cloudAccountId: { in: cloudAccountIds } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return records.map((record) => {
      return mapIngestionSnapshot(record);
    });
  };
}
