import { PushResourceEventsBody as ResourceEventsInput, ResourceEventsQuery } from '@api/schemas';
/**
 * @file resource-event.service.ts
 * @description Application service for resource change/event ingestion and queries.
 */

import {
  PaginatedResponseDto,
  ResourceEventDto,
  buildPaginationMeta,
  CountResponseDto,
  ResourceQueryScope,
} from '@discover-cloud/shared';
import { CreateResourceEventInput, ResourceEventFilters } from '@domain/models/resource-event.model';
import { IUnitOfWork } from '@domain/unit-of-work';
import { toResourceEventDto } from '../mappers/dto.mappers';

/**
 * Application service managing the ingestion and querying of audit trails,
 * state changes, and lifecycle events associated with integrated cloud resources.
 */
export class ResourceEventService {
  constructor(
    private readonly uow: IUnitOfWork,
  ) {}

  /**
   * Bulk ingests a collection of state change events captured from an external
   * cloud environment, mapping them to the internal entity structure.
   *
   * @param payload - The structured payload containing the batch of resource events.
   * @returns An object detailing the total number of events successfully persisted.
   */
  public async pushEvents(payload: ResourceEventsInput): Promise<CountResponseDto> {
    const inputs: CreateResourceEventInput[] = payload.events.map((e) => ({
      cloudAccountId: payload.cloudAccountId,
      provider: payload.provider,
      resourceId: e.resourceId,
      resourceType: e.resourceType,
      eventType: e.eventType,
      severity: e.severity,
      title: e.title,
      description: e.description,
      before: e.before,
      after: e.after,
      metadata: e.metadata,
      occurredAt: new Date(e.occurredAt),
    }));

    const count = await this.uow.transaction(async () => {
      return this.uow.repositories.resourceEvents.bulkCreate(inputs);
    });

    return { count };
  }

  /**
   * Retrieves a paginated sequence of historical resource events based on applied filters.
   * Essential for timeline construction and audit log visualization.
   *
   * @param filters - Constraints defining which events to extract (e.g., specific resource ID).
   * @param limit - Maximum number of events to return per page.
   * @param offset - The pagination offset.
   * @returns A paginated response mapping raw models to data transfer objects.
   */
  public async list(scope: ResourceQueryScope, query: ResourceEventsQuery): Promise<PaginatedResponseDto<ResourceEventDto>> {
    const { limit, offset, cloudAccountId, ...rest } = query;
    const filters: ResourceEventFilters = {
      ...rest,
      cloudAccountIds: cloudAccountId ? [cloudAccountId] : scope.cloudAccountIds,
    };
    const [records, totalItems] = await Promise.all([
      this.uow.repositories.resourceEvents.findMany(filters, limit, offset),
      this.uow.repositories.resourceEvents.count(filters),
    ]);

    return {
      items: records.map(toResourceEventDto),
      pagination: buildPaginationMeta(totalItems, limit, offset),
    };
  }
}
