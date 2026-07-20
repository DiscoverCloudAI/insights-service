/**
 * @file cost-record.prisma-repo.ts
 * @description Prisma implementation of the CostRecordRepository.
 */

import { CloudProvider } from '@discover-cloud/shared';
import { CostRecord, CostRecordFilters, CostSummary, CreateCostRecordInput } from '@domain/models';
import { ICostRecordRepository } from '@domain/repositories';
import { Prisma } from '@prisma/client';
import prisma, { PrismaDbClient } from '../prisma-client';
import { withTranslatedPrismaError } from '../prisma-error-utils';
import { mapCostRecord } from '../prisma.mappers';

/**
 * Prisma database repository implementation for Cost Records.
 * Extremely high-throughput repository responsible for managing vast volumes of
 * atomic billing line-items ingested directly from cloud provider APIs.
 */
export class CostRecordPrismaRepository implements ICostRecordRepository {
  constructor(private readonly db: PrismaDbClient = prisma) {}

  // ─── Write Operations ────────────────────────────────────────────────────────

  /**
   * Ingests a single atomic billing record into the data warehouse.
   *
   * @param input - The payload defining the financial cost, time period, and resource mapping.
   * @returns The newly created CostRecord domain entity.
   */
  public create = async (input: CreateCostRecordInput): Promise<CostRecord> => {
    const record = await withTranslatedPrismaError('CostRecord', async () => {
      return this.db.costRecord.create({
        data: {
          cloudAccountId: input.cloudAccountId,
          provider: input.provider,
          service: input.service,
          region: input.region,
          usageType: input.usageType,
          resourceId: input.resourceId,
          amount: new Prisma.Decimal(input.amount),
          currency: input.currency ?? 'USD',
          tags: (input.tags ?? {}) as Prisma.InputJsonValue,
          periodStart: input.periodStart,
          periodEnd: input.periodEnd,
        },
      });
    });

    return mapCostRecord(record);
  };

  /**
   * Ultra high-throughput bulk upsert ingestion optimized for massive billing report files.
   * Utilizes conflict resolution to silently ignore duplicate overlapping line items.
   *
   * @param inputs - A massive array of billing payloads to ingest.
   * @returns The exact numerical count of newly inserted records.
   */
  public bulkUpsert = async (inputs: CreateCostRecordInput[]): Promise<number> => {
    if (inputs.length === 0) {
      return 0;
    }

    const result = await withTranslatedPrismaError('CostRecord', async () => {
      return this.db.costRecord.createMany({
        data: inputs.map((input) => {
          return {
            cloudAccountId: input.cloudAccountId,
            provider: input.provider,
            service: input.service,
            region: input.region,
            usageType: input.usageType,
            resourceId: input.resourceId,
            amount: new Prisma.Decimal(input.amount),
            currency: input.currency ?? 'USD',
            tags: (input.tags ?? {}) as Prisma.InputJsonValue,
            periodStart: input.periodStart,
            periodEnd: input.periodEnd,
          };
        }),
        skipDuplicates: true,
      });
    });

    return result.count;
  };

  /**
   * Irreversibly purges all cost records bound to a specific cloud account.
   * Can result in the deletion of millions of rows; handled asynchronously.
   *
   * @param cloudAccountId - The targeted cloud account ID.
   * @returns The total number of records deleted.
   */
  public deleteByCloudAccount = async (cloudAccountId: string): Promise<number> => {
    const result = await withTranslatedPrismaError('CostRecord', async () => {
      return this.db.costRecord.deleteMany({ where: { cloudAccountId } });
    });

    return result.count;
  };

  // ─── Read Operations ─────────────────────────────────────────────────────────

  /**
   * Retrieves an atomic cost record strictly by its internal database ID.
   *
   * @param id - The unique internal identifier.
   * @returns The resolved CostRecord entity, or null if undiscovered.
   */
  public findById = async (id: string): Promise<CostRecord | null> => {
    const record = await this.db.costRecord.findUnique({ where: { id } });

    if (record) {
      return mapCostRecord(record);
    }

    return null;
  };

  /**
   * Executes a paginated query returning raw cost line items matching a filter schema.
   *
   * @param filters - The dynamic parameters used to restrict the result set.
   * @param limit - Maximum numerical boundary for records returned.
   * @param offset - Pagination cursor denoting where to begin extraction.
   * @returns A sorted array containing matching CostRecord entities.
   */
  public findMany = async (
    filters: CostRecordFilters,
    limit = 100,
    offset = 0,
  ): Promise<CostRecord[]> => {
    const records = await this.db.costRecord.findMany({
      where: this.buildWhere(filters),
      orderBy: { periodStart: 'desc' },
      take: limit,
      skip: offset,
    });

    return records.map((record) => {
      return mapCostRecord(record);
    });
  };

  /**
   * Calculates the total volume of raw cost records matching specific filters.
   *
   * @param filters - The dynamic parameters used to calculate the subset.
   * @returns The absolute count of matching records.
   */
  public count = async (filters: CostRecordFilters): Promise<number> => {
    return this.db.costRecord.count({ where: this.buildWhere(filters) });
  };

  // ─── Analytics Operations ────────────────────────────────────────────────────

  /**
   * Performs an in-memory aggregation of large datasets to produce a high-level
   * cost summary broken down by service, region, and provider.
   *
   * @param filters - The boundary conditions mapping the dataset to summarize.
   * @returns A comprehensively aggregated CostSummary object.
   */
  public getSummary = async (filters: CostRecordFilters): Promise<CostSummary> => {
    const records = await this.db.costRecord.findMany({
      where: this.buildWhere(filters),
      select: {
        amount: true,
        currency: true,
        service: true,
        region: true,
        provider: true,
      },
    });

    const byService: Record<string, number> = {};
    const byRegion: Record<string, number> = {};
    const byProvider: Record<string, number> = {};
    let totalAmount = 0;

    for (const r of records) {
      const amount = r.amount.toNumber();

      totalAmount += amount;
      byService[r.service] = (byService[r.service] ?? 0) + amount;
      byRegion[r.region] = (byRegion[r.region] ?? 0) + amount;
      byProvider[r.provider] = (byProvider[r.provider] ?? 0) + amount;
    }

    return {
      totalAmount,
      currency: filters.cloudAccountIds?.length ? (records[0]?.currency ?? 'USD') : 'USD',
      byService,
      byRegion,
      byProvider: byProvider as Record<CloudProvider, number>,
    };
  };

  /**
   * Executes an advanced raw SQL aggregation query to generate time-series
   * plotting data (e.g., daily spend, monthly spend) tailored for frontend charting.
   *
   * @param filters - The boundary conditions limiting the query.
   * @param groupBy - The temporal aggregation bucket size (day, week, month).
   * @returns An array of timestamped data points ready for charting.
   */
  public getTimeSeries = async (
    filters: CostRecordFilters,
    groupBy: 'day' | 'week' | 'month',
  ): Promise<{ period: Date; amount: number }[]> => {
    const truncMap = { day: 'day', week: 'week', month: 'month' } as const;
    const trunc = truncMap[groupBy];

    const whereClause = Prisma.sql`
      1=1
      ${
        filters.cloudAccountIds && filters.cloudAccountIds.length > 0
          ? Prisma.sql`AND "cloud_account_id" IN (${Prisma.join(filters.cloudAccountIds)})`
          : Prisma.empty
      }
      ${filters.periodStart ? Prisma.sql`AND "period_start" >= ${filters.periodStart}` : Prisma.empty}
      ${filters.periodEnd ? Prisma.sql`AND "period_end" <= ${filters.periodEnd}` : Prisma.empty}
    `;

    const rows = await prisma.$queryRaw<{ period: Date; amount: string }[]>`
      SELECT
        date_trunc(${trunc}, "period_start") AS period,
        SUM(amount)::text AS amount
      FROM cost_records
      WHERE ${whereClause}
      GROUP BY 1
      ORDER BY 1 ASC
    `;

    return rows.map((r) => {
      return { period: r.period, amount: parseFloat(r.amount) };
    });
  };

  // ─── Private Helpers ─────────────────────────────────────────────────────────

  /**
   * Constructs the deeply nested Prisma `where` clause used extensively in
   * filtering billing data.
   *
   * @param filters - The domain-level filter schema.
   * @returns The constructed Prisma query object.
   */
  private buildWhere = (filters: CostRecordFilters): Prisma.CostRecordWhereInput => {
    return {
      ...(filters.cloudAccountIds && filters.cloudAccountIds.length > 0
        ? { cloudAccountId: { in: filters.cloudAccountIds } }
        : {}),
      ...(filters.provider && { provider: filters.provider }),
      ...(filters.service && { service: filters.service }),
      ...(filters.region && { region: filters.region }),
      ...(filters.resourceId && { resourceId: filters.resourceId }),
      ...(filters.periodStart && { periodStart: { gte: filters.periodStart } }),
      ...(filters.periodEnd && { periodEnd: { lte: filters.periodEnd } }),
    };
  };
}
