/**
 * @file alert.service.ts
 * @description Application service for system + rule-driven alerts.
 */

import {
  AlertDto,
  AlertStatus,
  buildPaginationMeta,
  CountResponseDto,
  ResourceQueryScope,
  PaginatedResponseDto,
  ForbiddenError,
} from '@discover-cloud/shared';

import { CreateAlertInput, AlertFilters } from '@domain/models/alert.model';
import { AlertsQuery, UpdateAlertBody, ResolveByAccountBody, CreateAlertBody } from '@api/schemas';
import { IUnitOfWork } from '@domain/unit-of-work';
import { toAlertDto } from '../mappers/dto.mappers';

/**
 * Application service managing the generation, retrieval, and status progression
 * of operational and financial alerts.
 */
export class AlertService {
  constructor(
    private readonly uow: IUnitOfWork,
  ) {}

  /**
   * Internal mechanism for the rule-engine or background processors to generate a new alert.
   *
   * @param input - The payload defining the trigger and alert context.
   * @returns The generated alert mapped to its DTO.
   */
  public async create(input: CreateAlertBody): Promise<AlertDto> {
    const domainInput: CreateAlertInput = {

      cloudAccountId: input.cloudAccountId,
      provider: input.provider,
      alertRuleId: input.alertRuleId,
      resourceId: input.resourceId,
      resourceType: input.resourceType,
      severity: input.severity,
      title: input.title,
      message: input.message,
      metadata: input.metadata,
    };
    const alert = await this.uow.transaction(async () => {
      return this.uow.repositories.alerts.create(domainInput);
    });

    return toAlertDto(alert);
  }

  /**
   * Bulk resolves all active alerts associated with a specific cloud account.
   * Typically invoked when a cloud account is detached or purged.
   *
   * @param cloudAccountId - The unique identifier of the target cloud account.
   * @param resolvedBy - The identifier of the system or actor performing the resolution.
   * @returns The count of alerts successfully resolved.
   */
  public async resolveByCloudAccount(body: ResolveByAccountBody): Promise<CountResponseDto> {
    const count = await this.uow.transaction(async () => {
      return this.uow.repositories.alerts.resolveByCloudAccount(
        body.cloudAccountId,
        body.resolvedBy,
      );
    });

    return { count };
  }

  /**
   * Retrieves a paginated list of alerts based on specified filtering criteria.
   *
   * @param filters - Criteria to isolate specific alerts (e.g., status, workspace).
   * @param limit - Maximum number of alerts to return per page.
   * @param offset - The pagination offset.
   * @returns A paginated response wrapping the mapped alert data.
   */
  public async list(scope: ResourceQueryScope, query: AlertsQuery): Promise<PaginatedResponseDto<AlertDto>> {
    const { limit, offset, status, severity, cloudAccountId, ...rest } = query;
    const filters: AlertFilters = {
      ...rest,
      cloudAccountIds: cloudAccountId ? [cloudAccountId] : scope.cloudAccountIds,
    };

    const [records, totalItems] = await Promise.all([
      this.uow.repositories.alerts.findMany(filters, limit, offset),
      this.uow.repositories.alerts.count(filters),
    ]);

    return {
      items: records.map(toAlertDto),
      pagination: buildPaginationMeta(totalItems, limit, offset),
    };
  }

  /**
   * Mutates the workflow state of an existing alert, typically to acknowledge or resolve it.
   *
   * @param id - The unique identifier of the target alert.
   * @param status - The new operational status to apply.
   * @param actorId - The user identifier responsible for the state change.
   * @returns The updated alert.
   * @throws {ForbiddenError} Thrown if the alert cannot be located or is inaccessible.
   */
  public async updateStatus(id: string, body: UpdateAlertBody, actorId: string): Promise<AlertDto> {
    const status = body.status;

    return this.uow.transaction(async () => {
      const existing = await this.uow.repositories.alerts.findById(id);

      if (!existing) {
        throw new ForbiddenError('Alert not found or not accessible');
      }

      const update =
        status === AlertStatus.ACKNOWLEDGED
          ? { status, acknowledgedAt: new Date(), acknowledgedBy: actorId }
          : { status, resolvedAt: new Date(), resolvedBy: actorId };

      const updated = await this.uow.repositories.alerts.update(id, update);

      return toAlertDto(updated);
    });
  }
}
