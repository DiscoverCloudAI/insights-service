/**
 * @file resource-event.prisma-repo.ts
 * @description Prisma implementation of the ResourceEventRepository.
 */

import { Severity } from '@discover-cloud/shared';
import { CreateResourceEventInput, ResourceEvent, ResourceEventFilters } from '@domain/models';
import { IResourceEventRepository } from '@domain/repositories';
import { Prisma } from '@prisma/client';
import prisma, { PrismaDbClient } from '../prisma-client';
import { withTranslatedPrismaError } from '../prisma-error-utils';
import { mapResourceEvent } from '../prisma.mappers';

/**
 * Prisma database repository implementation for Resource Events.
 * Manages the immutable audit ledger tracking granular configuration mutations
 * and state transitions of cloud resources over time.
 */
export class ResourceEventPrismaRepository implements IResourceEventRepository {
  constructor(private readonly db: PrismaDbClient = prisma) {}

  // ─── Write Operations ────────────────────────────────────────────────────────

  /**
   * Appends a new atomic event record indicating a configuration change to a resource.
   *
   * @param input - The payload defining the mutation diff (before/after states).
   * @returns The fully instantiated ResourceEvent domain entity.
   */
  public create = async (input: CreateResourceEventInput): Promise<ResourceEvent> => {
    const record = await withTranslatedPrismaError('ResourceEvent', async () => {
      return this.db.resourceEvent.create({
        data: this.toData(input),
      });
    });

    return mapResourceEvent(record);
  };

  /**
   * High-throughput bulk ingestion of multiple resource events. Utilized extensively
   * when cloud synchronization pipelines detect widespread infrastructure changes.
   *
   * @param inputs - An array of mutation payloads to ingest.
   * @returns The total numerical count of records successfully appended.
   */
  public bulkCreate = async (inputs: CreateResourceEventInput[]): Promise<number> => {
    if (inputs.length === 0) {
      return 0;
    }

    const result = await withTranslatedPrismaError('ResourceEvent', async () => {
      return this.db.resourceEvent.createMany({
        data: inputs.map((input) => {
          return this.toData(input);
        }),
      });
    });

    return result.count;
  };

  /**
   * Irreversibly purges all event ledgers bound to a specific cloud account.
   * Typically executed only during account hard deletion.
   *
   * @param cloudAccountId - The targeted cloud account ID.
   * @returns The total number of event records deleted.
   */
  public deleteByCloudAccount = async (cloudAccountId: string): Promise<number> => {
    const result = await withTranslatedPrismaError('ResourceEvent', async () => {
      return this.db.resourceEvent.deleteMany({ where: { cloudAccountId } });
    });

    return result.count;
  };

  // ─── Read Operations ─────────────────────────────────────────────────────────

  /**
   * Retrieves an atomic resource event strictly by its internal database ID.
   *
   * @param id - The unique internal identifier.
   * @returns The resolved ResourceEvent entity, or null if undiscovered.
   */
  public findById = async (id: string): Promise<ResourceEvent | null> => {
    const record = await this.db.resourceEvent.findUnique({ where: { id } });

    if (record) {
      return mapResourceEvent(record);
    }

    return null;
  };

  /**
   * Executes a paginated query returning resource events matching a complex filter schema.
   *
   * @param filters - The dynamic parameters used to restrict the result set.
   * @param limit - Maximum numerical boundary for records returned.
   * @param offset - Pagination cursor denoting where to begin extraction.
   * @returns A sorted array containing matching ResourceEvent entities.
   */
  public findMany = async (
    filters: ResourceEventFilters,
    limit = 100,
    offset = 0,
  ): Promise<ResourceEvent[]> => {
    const records = await this.db.resourceEvent.findMany({
      where: this.buildWhere(filters),
      orderBy: { detectedAt: 'desc' },
      take: limit,
      skip: offset,
    });

    return records.map((record) => {
      return mapResourceEvent(record);
    });
  };

  /**
   * Calculates the total volume of events matching specific filters.
   *
   * @param filters - The dynamic parameters used to calculate the subset.
   * @returns The absolute count of matching event records.
   */
  public count = async (filters: ResourceEventFilters): Promise<number> => {
    return this.db.resourceEvent.count({ where: this.buildWhere(filters) });
  };

  // ─── Private Helpers ─────────────────────────────────────────────────────────

  /**
   * Internal mapper constructing the raw Prisma insertion payload.
   *
   * @param input - The domain DTO.
   * @returns The formatted Prisma payload.
   */
  private toData = (input: CreateResourceEventInput) => {
    return {
      workspaceId: input.workspaceId,
      cloudAccountId: input.cloudAccountId,
      provider: input.provider,
      resourceId: input.resourceId,
      resourceType: input.resourceType,
      eventType: input.eventType,
      severity: input.severity ?? Severity.INFO,
      title: input.title,
      description: input.description,
      before: (input.before ?? Prisma.DbNull) as Prisma.InputJsonValue,
      after: (input.after ?? Prisma.DbNull) as Prisma.InputJsonValue,
      metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      occurredAt: input.occurredAt,
    };
  };

  /**
   * Constructs the deeply nested Prisma `where` clause used extensively in read operations.
   *
   * @param filters - The domain-level filter schema.
   * @returns The constructed Prisma query object.
   */
  private buildWhere = (filters: ResourceEventFilters): Prisma.ResourceEventWhereInput => {
    return {
      workspaceId: filters.workspaceId,
      ...(filters.cloudAccountId && { cloudAccountId: filters.cloudAccountId }),
      ...(filters.resourceId && { resourceId: filters.resourceId }),
      ...(filters.resourceType && { resourceType: filters.resourceType }),
      ...(filters.eventType && { eventType: filters.eventType }),
      ...(filters.severity && { severity: filters.severity }),
      ...(filters.from || filters.to
        ? {
            detectedAt: {
              ...(filters.from && { gte: filters.from }),
              ...(filters.to && { lte: filters.to }),
            },
          }
        : {}),
    };
  };
}
