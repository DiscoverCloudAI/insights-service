/**
 * @file report.prisma-repo.ts
 * @description Prisma implementation of the ReportRepository.
 */

import { CreateReportInput, Report, ReportFilters, UpdateReportInput } from '@domain/models';
import { IReportRepository } from '@domain/repositories';
import { Prisma } from '@prisma/client';
import prisma, { PrismaDbClient } from '../prisma-client';
import { withTranslatedPrismaError } from '../prisma-error-utils';
import { mapReport } from '../prisma.mappers';

/**
 * Prisma database repository implementation for Financial and Operational Reports.
 * Manages the asynchronous lifecycle of complex, long-running data aggregations
 * exported by users (e.g., CSV cost exports, PDF compliance summaries).
 */
export class ReportPrismaRepository implements IReportRepository {
  constructor(private readonly db: PrismaDbClient = prisma) {}

  // ─── Write Operations ────────────────────────────────────────────────────────

  /**
   * Initializes a new report generation job within the database.
   *
   * @param input - The configuration payload including requested format and filters.
   * @returns The newly created Report domain entity, usually in a PENDING state.
   */
  public create = async (input: CreateReportInput): Promise<Report> => {
    const record = await withTranslatedPrismaError('Report', async () => {
      return this.db.report.create({
        data: {
          workspaceId: input.workspaceId,
          cloudAccountId: input.cloudAccountId,
          name: input.name,
          type: input.type,
          format: input.format,
          filters: (input.filters ?? {}) as Prisma.InputJsonValue,
          generatedBy: input.generatedBy,
          expiresAt: input.expiresAt,
        },
      });
    });

    return mapReport(record);
  };

  /**
   * Modifies the operational status of an existing report, capturing state transitions
   * (e.g., COMPLETED, FAILED) and attaching generated storage URLs.
   *
   * @param id - The unique internal identifier of the report job.
   * @param input - The subset of fields to update.
   * @returns The updated Report domain entity.
   */
  public update = async (id: string, input: UpdateReportInput): Promise<Report> => {
    const record = await withTranslatedPrismaError('Report', async () => {
      return this.db.report.update({
        where: { id },
        data: {
          ...(input.status && { status: input.status }),
          ...(input.storageUrl && { storageUrl: input.storageUrl }),
          ...(input.fileSizeBytes && { fileSizeBytes: input.fileSizeBytes }),
          ...(input.mimeType && { mimeType: input.mimeType }),
          ...(input.errorMessage && { errorMessage: input.errorMessage }),
          ...(input.generatedAt && { generatedAt: input.generatedAt }),
          ...(input.cleanedAt && { cleanedAt: input.cleanedAt }),
        },
      });
    });

    return mapReport(record);
  };

  /**
   * Irreversibly purges all report jobs bound to a specific cloud account.
   *
   * @param cloudAccountId - The targeted cloud account ID.
   * @returns The total number of report records deleted.
   */
  public deleteByCloudAccount = async (cloudAccountId: string): Promise<number> => {
    const result = await withTranslatedPrismaError('Report', async () => {
      return this.db.report.deleteMany({ where: { cloudAccountId } });
    });

    return result.count;
  };

  // ─── Read Operations ─────────────────────────────────────────────────────────

  /**
   * Retrieves a report job strictly by its internal database ID.
   *
   * @param id - The unique internal identifier.
   * @returns The resolved Report entity, or null if undiscovered.
   */
  public findById = async (id: string): Promise<Report | null> => {
    const record = await this.db.report.findUnique({ where: { id } });

    if (record) {
      return mapReport(record);
    }

    return null;
  };

  /**
   * Executes a paginated query returning report jobs matching a complex filter schema.
   *
   * @param filters - The dynamic parameters used to restrict the result set.
   * @param limit - Maximum numerical boundary for records returned.
   * @param offset - Pagination cursor denoting where to begin extraction.
   * @returns A sorted array containing matching Report entities.
   */
  public findMany = async (filters: ReportFilters, limit = 100, offset = 0): Promise<Report[]> => {
    const records = await this.db.report.findMany({
      where: this.buildWhere(filters),
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });

    return records.map((record) => {
      return mapReport(record);
    });
  };

  /**
   * Calculates the total volume of report jobs matching specific filters.
   *
   * @param filters - The dynamic parameters used to calculate the subset.
   * @returns The absolute count of matching reports.
   */
  public count = async (filters: ReportFilters): Promise<number> => {
    return this.db.report.count({ where: this.buildWhere(filters) });
  };

  /**
   * Extracts all completed reports that have exceeded their data retention lifecycle
   * and need their underlying storage blobs purged by a background worker.
   *
   * @returns A mapped array of expired Report entities.
   */
  public findExpired = async (): Promise<Report[]> => {
    const records = await this.db.report.findMany({
      where: {
        expiresAt: { lt: new Date() },
        cleanedAt: null,
      },
      orderBy: { expiresAt: 'asc' },
    });

    return records.map((record) => {
      return mapReport(record);
    });
  };

  // ─── Private Helpers ─────────────────────────────────────────────────────────

  /**
   * Constructs the deep Prisma `where` clause used extensively in read operations.
   *
   * @param filters - The domain-level filter schema.
   * @returns The constructed Prisma query object.
   */
  private buildWhere = (filters: ReportFilters): Prisma.ReportWhereInput => {
    return {
      workspaceId: filters.workspaceId,
      ...(filters.cloudAccountId && { cloudAccountId: filters.cloudAccountId }),
      ...(filters.type && { type: filters.type }),
      ...(filters.status && { status: filters.status }),
      ...(filters.format && { format: filters.format }),
    };
  };
}
