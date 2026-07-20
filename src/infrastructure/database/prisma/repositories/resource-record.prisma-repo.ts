/**
 * @file resource-record.prisma-repo.ts
 * @description Prisma implementation of the ResourceRecordRepository.
 */

import {
  CreateResourceRecordInput,
  LatestResourceSnapshot,
  ResourceRecord,
  ResourceRecordFilters,
} from '@domain/models';
import { IResourceRecordRepository } from '@domain/repositories';
import { Prisma } from '@prisma/client';
import prisma, { PrismaDbClient } from '../prisma-client';
import { withTranslatedPrismaError } from '../prisma-error-utils';
import { mapResourceRecord } from '../prisma.mappers';

/**
 * Prisma database repository implementation for Cloud Resource Records.
 * Extremely high-volume repository responsible for managing periodic configuration
 * snapshots of all active external cloud resources tracked by the platform.
 */
export class ResourceRecordPrismaRepository implements IResourceRecordRepository {
  constructor(private readonly db: PrismaDbClient = prisma) {}

  // ─── Write Operations ────────────────────────────────────────────────────────

  /**
   * Ingests a new atomic configuration snapshot of a cloud resource into the database.
   *
   * @param input - The payload defining the state of the resource at a specific point in time.
   * @returns The newly created ResourceRecord domain entity.
   */
  public create = async (input: CreateResourceRecordInput): Promise<ResourceRecord> => {
    const record = await withTranslatedPrismaError('ResourceRecord', async () => {
      return this.db.resourceRecord.create({
        data: this.toData(input),
      });
    });

    return mapResourceRecord(record);
  };

  /**
   * High-throughput bulk ingestion of resource snapshots. Utilized by synchronization
   * pipelines handling massive infrastructure payloads from AWS, GCP, or Azure.
   *
   * @param inputs - A large array of resource snapshot payloads to ingest.
   * @returns The exact numerical count of newly inserted records.
   */
  public bulkCreate = async (inputs: CreateResourceRecordInput[]): Promise<number> => {
    if (inputs.length === 0) {
      return 0;
    }

    const result = await withTranslatedPrismaError('ResourceRecord', async () => {
      return this.db.resourceRecord.createMany({
        data: inputs.map((input) => {
          return this.toData(input);
        }),
        skipDuplicates: true,
      });
    });

    return result.count;
  };

  /**
   * Logically flags active resources as deleted following their disappearance
   * from an upstream cloud provider API response. Preserves historical audit traces.
   *
   * @param cloudAccountId - The targeted cloud account ID.
   * @param resourceIds - The explicit array of resource IDs to flag as destroyed.
   * @param deletedAt - The timestamp denoting the time of destruction/detection.
   * @returns The total number of resources flagged.
   */
  public markDeleted = async (
    cloudAccountId: string,
    resourceIds: string[],
    deletedAt: Date,
  ): Promise<number> => {
    const result = await withTranslatedPrismaError('ResourceRecord', async () => {
      return this.db.resourceRecord.updateMany({
        where: {
          cloudAccountId,
          resourceId: { in: resourceIds },
          deletedAt: null,
        },
        data: { deletedAt },
      });
    });

    return result.count;
  };

  /**
   * Irreversibly purges all resource snapshots bound to a specific cloud account.
   * Can involve deleting millions of historical rows.
   *
   * @param cloudAccountId - The targeted cloud account ID.
   * @returns The total number of records permanently deleted.
   */
  public deleteByCloudAccount = async (cloudAccountId: string): Promise<number> => {
    const result = await withTranslatedPrismaError('ResourceRecord', async () => {
      return this.db.resourceRecord.deleteMany({ where: { cloudAccountId } });
    });

    return result.count;
  };

  // ─── Read Operations ─────────────────────────────────────────────────────────

  /**
   * Retrieves an atomic resource snapshot strictly by its internal database ID.
   *
   * @param id - The unique internal identifier.
   * @returns The resolved ResourceRecord entity, or null if undiscovered.
   */
  public findById = async (id: string): Promise<ResourceRecord | null> => {
    const record = await this.db.resourceRecord.findUnique({ where: { id } });

    if (record) {
      return mapResourceRecord(record);
    }

    return null;
  };

  /**
   * Executes a paginated query returning resource snapshots matching a complex filter schema.
   *
   * @param filters - The dynamic parameters used to restrict the result set.
   * @param limit - Maximum numerical boundary for records returned.
   * @param offset - Pagination cursor denoting where to begin extraction.
   * @returns A sorted array containing matching ResourceRecord entities.
   */
  public findMany = async (
    filters: ResourceRecordFilters,
    limit = 100,
    offset = 0,
  ): Promise<ResourceRecord[]> => {
    const records = await this.db.resourceRecord.findMany({
      where: this.buildWhere(filters),
      orderBy: { recordedAt: 'desc' },
      take: limit,
      skip: offset,
    });

    return records.map((record) => {
      return mapResourceRecord(record);
    });
  };

  /**
   * Calculates the total logical volume of resource snapshots matching specific filters.
   *
   * @param filters - The dynamic parameters used to calculate the subset.
   * @returns The absolute count of matching records.
   */
  public count = async (filters: ResourceRecordFilters): Promise<number> => {
    return this.db.resourceRecord.count({ where: this.buildWhere(filters) });
  };

  /**
   * Retrieves the raw chronological timeline of snapshots for a single specific
   * cloud resource, enabling "time-travel" auditing of its configuration lifecycle.
   *
   * @param cloudAccountId - The bounding cloud account ID.
   * @param resourceId - The specific cloud resource being audited.
   * @param limit - Maximum numerical boundary for historical points returned.
   * @returns An array containing the historical timeline of ResourceRecord entities.
   */
  public findHistory = async (
    cloudAccountId: string,
    resourceId: string,
    limit = 50,
  ): Promise<ResourceRecord[]> => {
    const records = await this.db.resourceRecord.findMany({
      where: { cloudAccountId, resourceId },
      orderBy: { recordedAt: 'desc' },
      take: limit,
    });

    return records.map((record) => {
      return mapResourceRecord(record);
    });
  };

  /**
   * Compresses massive historical snapshot timelines to project the single most
   * recent, actively valid state for every distinct resource matching the filters.
   * Utilized extensively for generating real-time inventory dashboards.
   *
   * @param filters - The boundary conditions limiting the query space.
   * @returns An array containing the flattened LatestResourceSnapshot entities.
   */
  public findLatest = async (filters: ResourceRecordFilters): Promise<LatestResourceSnapshot[]> => {
    // Get the most recent snapshot per (cloudAccountId, resourceId)
    const rows = await prisma.$queryRaw<LatestResourceSnapshot[]>`
      SELECT DISTINCT ON ("cloud_account_id", "resource_id")
        "resource_id"      AS "resourceId",
        "resource_type"    AS "resourceType",
        "cloud_account_id" AS "cloudAccountId",
        "provider",
        "region",
        "name",
        "status",
        "tags",
        "metadata",
        "first_seen_at"    AS "firstSeenAt",
        "last_seen_at"     AS "lastSeenAt",
        "deleted_at"       AS "deletedAt"
      FROM resource_records
      WHERE 1=1
        ${
          filters.cloudAccountIds && filters.cloudAccountIds.length > 0
            ? Prisma.sql`AND "cloud_account_id" IN (${Prisma.join(filters.cloudAccountIds)})`
            : Prisma.empty
        }
        ${filters.resourceType ? Prisma.sql`AND "resource_type" = ${filters.resourceType}` : Prisma.empty}
        ${!filters.includeDeleted ? Prisma.sql`AND "deleted_at" IS NULL` : Prisma.empty}
      ORDER BY "cloud_account_id", "resource_id", "recorded_at" DESC
    `;

    return rows;
  };

  // ─── Private Helpers ─────────────────────────────────────────────────────────

  /**
   * Internal mapper constructing the raw Prisma insertion payload.
   *
   * @param input - The domain DTO.
   * @returns The formatted Prisma payload.
   */
  private toData = (input: CreateResourceRecordInput) => {
    return {
      cloudAccountId: input.cloudAccountId,
      provider: input.provider,
      resourceId: input.resourceId,
      resourceType: input.resourceType,
      region: input.region,
      name: input.name,
      status: input.status,
      tags: (input.tags ?? {}) as Prisma.InputJsonValue,
      metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      firstSeenAt: input.firstSeenAt,
      lastSeenAt: input.lastSeenAt,
      deletedAt: input.deletedAt,
      isChanged: input.isChanged ?? false,
    };
  };

  /**
   * Constructs the deeply nested Prisma `where` clause used extensively in read operations.
   *
   * @param filters - The domain-level filter schema.
   * @returns The constructed Prisma query object.
   */
  private buildWhere = (filters: ResourceRecordFilters): Prisma.ResourceRecordWhereInput => {
    return {
      ...(filters.cloudAccountIds && filters.cloudAccountIds.length > 0
        ? { cloudAccountId: { in: filters.cloudAccountIds } }
        : {}),
      ...(filters.provider && { provider: filters.provider }),
      ...(filters.resourceType && { resourceType: filters.resourceType }),
      ...(filters.resourceId && { resourceId: filters.resourceId }),
      ...(filters.isChanged !== undefined && { isChanged: filters.isChanged }),
      ...(!filters.includeDeleted && { deletedAt: null }),
    };
  };
}
