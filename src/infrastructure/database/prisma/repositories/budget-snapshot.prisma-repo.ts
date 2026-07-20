/**
 * @file budget-snapshot.prisma-repo.ts
 * @description Prisma implementation of the BudgetSnapshotRepository.
 */

import { BudgetStatus } from '@discover-cloud/shared';
import { BudgetSnapshot, BudgetSnapshotFilters, CreateBudgetSnapshotInput } from '@domain/models';
import { IBudgetSnapshotRepository } from '@domain/repositories';
import { Prisma } from '@prisma/client';
import prisma, { PrismaDbClient } from '../prisma-client';
import { withTranslatedPrismaError } from '../prisma-error-utils';
import { mapBudgetSnapshot } from '../prisma.mappers';

type RawBudgetRow = Omit<BudgetSnapshot, 'limitAmount' | 'actualSpend' | 'forecastSpend'> & {
  limitAmount: string;
  actualSpend: string;
  forecastSpend: string;
};

/**
 * Prisma database repository implementation for Budget Snapshots.
 * Manages the immutable historical tracking of budget utilization over time,
 * capturing limits, actual spends, and predictive forecasts.
 */
export class BudgetSnapshotPrismaRepository implements IBudgetSnapshotRepository {
  constructor(private readonly db: PrismaDbClient = prisma) {}

  // ─── Write Operations ────────────────────────────────────────────────────────

  /**
   * Records a singular static snapshot of a budget's current financial state.
   *
   * @param input - The payload defining the financial limits and actual spending.
   * @returns The newly created BudgetSnapshot domain entity.
   */
  public create = async (input: CreateBudgetSnapshotInput): Promise<BudgetSnapshot> => {
    const record = await withTranslatedPrismaError('BudgetSnapshot', async () => {
      return this.db.budgetSnapshot.create({
        data: this.toData(input),
      });
    });

    return mapBudgetSnapshot(record);
  };

  /**
   * High-throughput bulk ingestion of multiple budget snapshots. Extensively used
   * during daily automated financial aggregation pipelines.
   *
   * @param inputs - An array of snapshot payloads to ingest.
   * @returns The total numerical count of records successfully ingested.
   */
  public bulkCreate = async (inputs: CreateBudgetSnapshotInput[]): Promise<number> => {
    if (inputs.length === 0) {
      return 0;
    }

    const result = await withTranslatedPrismaError('BudgetSnapshot', async () => {
      return this.db.budgetSnapshot.createMany({
        data: inputs.map((input) => {
          return this.toData(input);
        }),
        skipDuplicates: true,
      });
    });

    return result.count;
  };

  /**
   * Irreversibly purges all snapshots bound to a specific cloud account.
   *
   * @param cloudAccountId - The targeted cloud account ID.
   * @returns The total number of snapshots deleted.
   */
  public deleteByCloudAccount = async (cloudAccountId: string): Promise<number> => {
    const result = await withTranslatedPrismaError('BudgetSnapshot', async () => {
      return this.db.budgetSnapshot.deleteMany({ where: { cloudAccountId } });
    });

    return result.count;
  };

  // ─── Read Operations ─────────────────────────────────────────────────────────

  /**
   * Retrieves a snapshot strictly by its internal database ID.
   *
   * @param id - The unique internal identifier.
   * @returns The resolved BudgetSnapshot entity, or null if undiscovered.
   */
  public findById = async (id: string): Promise<BudgetSnapshot | null> => {
    const record = await this.db.budgetSnapshot.findUnique({ where: { id } });

    if (record) {
      return mapBudgetSnapshot(record);
    }

    return null;
  };

  /**
   * Executes a paginated query returning snapshots matching a filter schema.
   *
   * @param filters - The dynamic parameters used to restrict the result set.
   * @param limit - Maximum numerical boundary for records returned.
   * @param offset - Pagination cursor denoting where to begin extraction.
   * @returns A sorted array containing matching BudgetSnapshot entities.
   */
  public findMany = async (
    filters: BudgetSnapshotFilters,
    limit = 100,
    offset = 0,
  ): Promise<BudgetSnapshot[]> => {
    const records = await this.db.budgetSnapshot.findMany({
      where: this.buildWhere(filters),
      orderBy: { recordedAt: 'desc' },
      take: limit,
      skip: offset,
    });

    return records.map((record) => {
      return mapBudgetSnapshot(record);
    });
  };

  /**
   * Calculates the total volume of snapshots matching specific filters.
   *
   * @param filters - The dynamic parameters used to calculate the subset.
   * @returns The absolute count of matching snapshots.
   */
  public count = async (filters: BudgetSnapshotFilters): Promise<number> => {
    return this.db.budgetSnapshot.count({ where: this.buildWhere(filters) });
  };

  /**
   * Extracts the single most recent snapshot for every distinct budget definition
   * matching the provided filters. Utilizes complex distinct querying to
   * compress historical data into a current-state view.
   *
   * @param filters - The boundary conditions for the search.
   * @returns An array containing the latest BudgetSnapshot for each distinct budget.
   */
  public findLatest = async (filters: BudgetSnapshotFilters): Promise<BudgetSnapshot[]> => {
    // Most recent snapshot per (cloudAccountId, name)
    const rows = await prisma.$queryRaw<RawBudgetRow[]>`
      SELECT DISTINCT ON ("cloud_account_id", "name")
        id,
        "workspace_id"     AS "workspaceId",
        "cloud_account_id" AS "cloudAccountId",
        provider,
        name,
        "limit_amount"     AS "limitAmount",
        "actual_spend"     AS "actualSpend",
        "forecast_spend"   AS "forecastSpend",
        currency,
        period,
        status,
        "recorded_at"      AS "recordedAt"
      FROM budget_snapshots
      WHERE 1=1
        ${filters.cloudAccountIds && filters.cloudAccountIds.length > 0 ? Prisma.sql`AND "cloud_account_id" IN (${Prisma.join(filters.cloudAccountIds)})` : Prisma.empty}
        ${filters.status ? Prisma.sql`AND status = ${filters.status}` : Prisma.empty}
        ${filters.period ? Prisma.sql`AND period = ${filters.period}` : Prisma.empty}
      ORDER BY "cloud_account_id", "name", "recorded_at" DESC
    `;

    return rows.map((r) => {
      return {
        ...r,
        limitAmount: parseFloat(r.limitAmount),
        actualSpend: parseFloat(r.actualSpend),
        forecastSpend: parseFloat(r.forecastSpend),
      };
    });
  };

  /**
   * Rapidly identifies all budgets within a workspace that are currently in a
   * breached or warning state according to their most recent snapshot.
   *
   * @param cloudAccountIds - The targeted cloud account IDs.
   * @returns An array of breached BudgetSnapshot entities.
   */
  public async findBreached(cloudAccountIds: string[]): Promise<BudgetSnapshot[]> {
    // Latest snapshot per budget, filtered to WARNING or EXCEEDED
    const rows = await prisma.$queryRaw<RawBudgetRow[]>`
      SELECT DISTINCT ON ("cloud_account_id", "name")
        id,
        "workspace_id"     AS "workspaceId",
        "cloud_account_id" AS "cloudAccountId",
        provider,
        name,
        "limit_amount"     AS "limitAmount",
        "actual_spend"     AS "actualSpend",
        "forecast_spend"   AS "forecastSpend",
        currency,
        period,
        status,
        "recorded_at"      AS "recordedAt"
      FROM budget_snapshots
      WHERE "cloud_account_id" IN (${Prisma.join(cloudAccountIds)})
        AND status IN ('WARNING', 'EXCEEDED')
      ORDER BY "cloud_account_id", "name", "recorded_at" DESC
    `;

    return rows.map((r) => {
      return {
        ...r,
        limitAmount: parseFloat(r.limitAmount),
        actualSpend: parseFloat(r.actualSpend),
        forecastSpend: parseFloat(r.forecastSpend),
      };
    });
  };

  // ─── Private Helpers ─────────────────────────────────────────────────────────

  /**
   * Internal mapper to construct the Prisma insertion payload.
   *
   * @param input - The domain DTO.
   * @returns The formatted Prisma payload.
   */
  private toData = (input: CreateBudgetSnapshotInput) => {
    return {
      workspaceId: input.workspaceId,
      cloudAccountId: input.cloudAccountId,
      provider: input.provider,
      name: input.name,
      limitAmount: new Prisma.Decimal(input.limitAmount),
      actualSpend: new Prisma.Decimal(input.actualSpend),
      forecastSpend: new Prisma.Decimal(input.forecastSpend),
      currency: input.currency ?? 'USD',
      period: input.period,
      status: input.status ?? BudgetStatus.OK,
    };
  };

  /**
   * Constructs the deep Prisma `where` clause used defensively across read operations.
   *
   * @param filters - The domain-level filter schema.
   * @returns The constructed Prisma query object.
   */
  private buildWhere = (filters: BudgetSnapshotFilters): Prisma.BudgetSnapshotWhereInput => {
    return {
      ...(filters.cloudAccountIds && filters.cloudAccountIds.length > 0
          ? { cloudAccountId: { in: filters.cloudAccountIds } }
          : {}),
      ...(filters.provider && { provider: filters.provider }),
      ...(filters.status && { status: filters.status }),
      ...(filters.period && { period: filters.period }),
    };
  };
}
