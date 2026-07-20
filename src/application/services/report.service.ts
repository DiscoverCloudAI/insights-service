/**
 * @file report.service.ts
 * @description Application service for report generation lifecycle.
 */

import {
  buildPaginationMeta,
  CountResponseDto,
  ForbiddenError,
  PaginatedResponseDto,
  RabbitMQClient,
  ReportDto,
  ResourceQueryScope,
} from '@discover-cloud/shared';
import { CreateReportInput, Report, ReportFilters, UpdateReportInput } from '@domain/models/report.model';
import { ReportsQuery } from '@api/schemas';
import { IUnitOfWork } from '@domain/unit-of-work';
import { toReportDto } from '../mappers/dto.mappers';

/**
 * Application service orchestrating the asynchronous generation, tracking,
 * and retrieval of exportable data reports (e.g., PDFs, CSVs, Excel files).
 */
export class ReportService {
  constructor(
    private readonly uow: IUnitOfWork,
    private readonly mqClient: RabbitMQClient,
  ) {}

  /**
   * Internal helper enforcing access control constraints prior to returning a specific report.
   *
   * @param id - The target report identifier.
   * @param workspaceId - The requesting workspace identifier.
   * @returns The raw report entity if access is permitted.
   * @throws {ForbiddenError} Thrown if the report does not exist or belongs to another workspace.
   */
  private async _requireReport(id: string, scope: { cloudAccountIds: string[] }): Promise<Report> {
    const report = await this.uow.repositories.reports.findById(id);

    if (!report || (report.cloudAccountId && !scope.cloudAccountIds.includes(report.cloudAccountId))) {
      throw new ForbiddenError('Report not found or not accessible');
    }

    return report;
  }

  /**
   * Initiates a new async report generation sequence. Persists a pending database record
   * and immediately dispatches a message to the worker queue to trigger rendering.
   *
   * @param input - The configuration defining the report's layout, type, and format.
   * @returns The generated pending report DTO.
   */
  public async create(input: CreateReportInput): Promise<ReportDto> {
    const report = await this.uow.transaction(async () => {
      return this.uow.repositories.reports.create(input);
    });

    await this.mqClient.publishEvent('report.requested', {
      source: 'insights-service',
      actor: { type: 'SERVICE', id: 'insights-service' },
      data: { reportId: report.id, type: report.type, format: report.format },
      occurredAt: new Date().toISOString(),
    });

    return toReportDto(report);
  }

  /**
   * Retrieves a paginated list of generated or pending reports spanning the workspace.
   *
   * @param filters - The criteria limiting the returned reports.
   * @param limit - Maximum number of reports to return per page.
   * @param offset - The pagination offset.
   * @returns A paginated response mapping raw models to data transfer objects.
   */
  public async list(scope: ResourceQueryScope, query: ReportsQuery): Promise<PaginatedResponseDto<ReportDto>> {
    const { limit, offset, cloudAccountId, ...rest } = query;
    const filters: ReportFilters = {
      ...rest,
      cloudAccountIds: cloudAccountId ? [cloudAccountId] : scope.cloudAccountIds,
    };
    const [records, totalItems] = await Promise.all([
      this.uow.repositories.reports.findMany(filters, limit, offset),
      this.uow.repositories.reports.count(filters),
    ]);

    return {
      items: records.map(toReportDto),
      pagination: buildPaginationMeta(totalItems, limit, offset),
    };
  }

  /**
   * Retrieves the comprehensive metadata and storage linkage for a specific report.
   *
   * @param id - The unique identifier of the target report.
   * @param workspaceId - The identifier of the requesting workspace to enforce isolation.
   * @returns The mapped report data transfer object.
   */
  public async getById(id: string, scope: ResourceQueryScope): Promise<ReportDto> {
    const report = await this._requireReport(id, scope);

    return toReportDto(report);
  }

  /**
   * Modifies the metadata of a report. Generally utilized by background worker hooks
   * to append storage URIs and update the status to "COMPLETED" or "FAILED".
   *
   * @param id - The unique identifier of the report.
   * @param input - The payload containing the changed attributes.
   * @returns The updated report DTO.
   * @throws {ForbiddenError} Thrown if the report cannot be found.
   */
  public async update(id: string, input: UpdateReportInput): Promise<ReportDto> {
    return this.uow.transaction(async () => {
      const existing = await this.uow.repositories.reports.findById(id);

      if (!existing) {
        throw new ForbiddenError('Report not found');
      }

      const updated = await this.uow.repositories.reports.update(id, input);

      return toReportDto(updated);
    });
  }

  /**
   * Scans the database for reports that have exceeded their configured retention period.
   * Allows external chronological jobs to harvest orphaned records and orchestrate
   * deep storage cleanup sequences.
   *
   * @returns An array of expired raw report entities.
   */
  public async cleanupExpired(): Promise<Report[]> {
    return this.uow.repositories.reports.findExpired();
  }
}
