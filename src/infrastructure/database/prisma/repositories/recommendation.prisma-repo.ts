/**
 * @file recommendation.prisma-repo.ts
 * @description Prisma implementation of the RecommendationRepository.
 */

import { RecommendationStatus, Severity } from '@discover-cloud/shared';
import {
  CreateRecommendationInput,
  Recommendation,
  RecommendationFilters,
  UpdateRecommendationInput,
} from '@domain/models';
import { IRecommendationRepository } from '@domain/repositories';
import { Prisma } from '@prisma/client';
import prisma, { PrismaDbClient } from '../prisma-client';
import { withTranslatedPrismaError } from '../prisma-error-utils';
import { mapRecommendation } from '../prisma.mappers';

/**
 * Prisma database repository implementation for Advisory Recommendations.
 * Manages the lifecycle of AI-driven cost-saving and security optimization
 * suggestions bound to specific cloud resources.
 */
export class RecommendationPrismaRepository implements IRecommendationRepository {
  constructor(private readonly db: PrismaDbClient = prisma) {}

  // ─── Write Operations ────────────────────────────────────────────────────────

  /**
   * Records a new advisory recommendation directly into the database.
   *
   * @param input - The payload defining the target resource, category, and estimated savings.
   * @returns The fully instantiated Recommendation domain entity.
   */
  public create = async (input: CreateRecommendationInput): Promise<Recommendation> => {
    const record = await withTranslatedPrismaError('Recommendation', async () => {
      return this.db.recommendation.create({
        data: this.toData(input),
      });
    });

    return mapRecommendation(record);
  };

  /**
   * High-throughput bulk ingestion of newly generated recommendations.
   * Used heavily when batch-analyzing thousands of newly ingested cloud resources.
   *
   * @param inputs - An array of recommendation payloads to ingest.
   * @returns The total numerical count of records successfully created.
   */
  public bulkCreate = async (inputs: CreateRecommendationInput[]): Promise<number> => {
    if (inputs.length === 0) {
      return 0;
    }

    const result = await withTranslatedPrismaError('Recommendation', async () => {
      return this.db.recommendation.createMany({
        data: inputs.map((input) => {
          return this.toData(input);
        }),
      });
    });

    return result.count;
  };

  /**
   * Modifies the mutable lifecycle states of an existing recommendation,
   * tracking when it is applied, dismissed, or marked stale.
   *
   * @param id - The unique internal identifier of the recommendation.
   * @param input - The subset of fields to update.
   * @returns The updated Recommendation domain entity.
   */
  public update = async (id: string, input: UpdateRecommendationInput): Promise<Recommendation> => {
    const record = await withTranslatedPrismaError('Recommendation', async () => {
      return this.db.recommendation.update({
        where: { id },
        data: {
          ...(input.status && { status: input.status }),
          ...(input.appliedAt && { appliedAt: input.appliedAt }),
          ...(input.appliedBy && { appliedBy: input.appliedBy }),
          ...(input.dismissedAt && { dismissedAt: input.dismissedAt }),
          ...(input.dismissedBy && { dismissedBy: input.dismissedBy }),
          ...(input.staleAt && { staleAt: input.staleAt }),
        },
      });
    });

    return mapRecommendation(record);
  };

  /**
   * Bulk marks all previously OPEN recommendations for a specific resource as STALE.
   * Triggered when a newer background analysis generates fresher advisory logic
   * for the exact same resource footprint.
   *
   * @param cloudAccountId - The cloud account bounding the resource.
   * @param resourceId - The specific cloud resource being analyzed.
   * @param staleAt - The absolute timestamp denoting when staleness occurred.
   * @returns The total number of recommendations forcefully invalidated.
   */
  public markStaleByResource = async (
    cloudAccountId: string,
    resourceId: string,
    staleAt: Date,
  ): Promise<number> => {
    const result = await withTranslatedPrismaError('Recommendation', async () => {
      return this.db.recommendation.updateMany({
        where: {
          cloudAccountId,
          resourceId,
          status: RecommendationStatus.OPEN,
        },
        data: { staleAt },
      });
    });

    return result.count;
  };

  /**
   * Irreversibly purges all recommendations bound to a specific cloud account.
   *
   * @param cloudAccountId - The targeted cloud account ID.
   * @returns The total number of recommendations deleted.
   */
  public deleteByCloudAccount = async (cloudAccountId: string): Promise<number> => {
    const result = await withTranslatedPrismaError('Recommendation', async () => {
      return this.db.recommendation.deleteMany({ where: { cloudAccountId } });
    });

    return result.count;
  };

  // ─── Read Operations ─────────────────────────────────────────────────────────

  /**
   * Retrieves a recommendation strictly by its internal database ID.
   *
   * @param id - The unique internal identifier.
   * @returns The resolved Recommendation entity, or null if undiscovered.
   */
  public findById = async (id: string): Promise<Recommendation | null> => {
    const record = await this.db.recommendation.findUnique({ where: { id } });

    if (record) {
      return mapRecommendation(record);
    }

    return null;
  };

  /**
   * Executes a paginated query returning recommendations matching a complex filter schema.
   *
   * @param filters - The dynamic parameters used to restrict the result set.
   * @param limit - Maximum numerical boundary for records returned.
   * @param offset - Pagination cursor denoting where to begin extraction.
   * @returns A sorted array containing matching Recommendation entities.
   */
  public findMany = async (
    filters: RecommendationFilters,
    limit = 100,
    offset = 0,
  ): Promise<Recommendation[]> => {
    const records = await this.db.recommendation.findMany({
      where: this.buildWhere(filters),
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });

    return records.map((record) => {
      return mapRecommendation(record);
    });
  };

  /**
   * Calculates the total volume of recommendations matching specific filters.
   *
   * @param filters - The dynamic parameters used to calculate the subset.
   * @returns The absolute count of matching recommendations.
   */
  public count = async (filters: RecommendationFilters): Promise<number> => {
    return this.db.recommendation.count({ where: this.buildWhere(filters) });
  };

  // ─── Private Helpers ─────────────────────────────────────────────────────────

  /**
   * Internal mapper constructing the raw Prisma insertion payload.
   *
   * @param input - The domain DTO.
   * @returns The formatted Prisma payload.
   */
  private toData = (input: CreateRecommendationInput) => {
    return {
      workspaceId: input.workspaceId,
      cloudAccountId: input.cloudAccountId,
      provider: input.provider,
      resourceId: input.resourceId,
      resourceType: input.resourceType,
      category: input.category,
      severity: input.severity ?? Severity.INFO,
      title: input.title,
      description: input.description,
      estimatedSaving:
        input.estimatedSaving !== null && input.estimatedSaving !== undefined
          ? new Prisma.Decimal(input.estimatedSaving)
          : null,
      estimatedSavingCurrency: input.estimatedSavingCurrency ?? 'USD',
      metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      expiresAt: input.expiresAt,
      staleAt: input.staleAt,
    };
  };

  /**
   * Constructs the deeply nested Prisma `where` clause used extensively in read operations.
   *
   * @param filters - The domain-level filter schema.
   * @returns The constructed Prisma query object.
   */
  private buildWhere = (filters: RecommendationFilters): Prisma.RecommendationWhereInput => {
    return {
      workspaceId: filters.workspaceId,
      ...(filters.cloudAccountId && { cloudAccountId: filters.cloudAccountId }),
      ...(filters.provider && { provider: filters.provider }),
      ...(filters.category && { category: filters.category }),
      ...(filters.severity && { severity: filters.severity }),
      ...(filters.status && { status: filters.status }),
      ...(filters.resourceId && { resourceId: filters.resourceId }),
    };
  };
}
