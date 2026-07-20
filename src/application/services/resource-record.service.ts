/**
 * @file resource-record.service.ts
 * @description Application service for resource inventory ingestion and queries.
 */

import { PushResourceBody, MarkDeletedBody, ResourceHistoryQuery } from '@api/schemas';
import {
  NotFoundError,
  CountResponseDto,
  LatestResourceSnapshotDto,
  ResourceRecordDto,
  ResourceQueryScope,
} from '@discover-cloud/shared';
import {
  CreateResourceRecordInput,
  ResourceRecordFilters,
} from '@domain/models/resource-record.model';
import { IUnitOfWork } from '@domain/unit-of-work';
import { toLatestResourceSnapshotDto, toResourceRecordDto } from '../mappers/dto.mappers';

/**
 * Application service managing the ingestion and historical tracking of
 * cloud resource configurations and status indicators (inventory).
 */
export class ResourceRecordService {
  constructor(
    private readonly uow: IUnitOfWork,
  ) {}

  /**
   * Bulk ingests a collection of cloud resource snapshots retrieved during a synchronization pass.
   *
   * @param payload - The structured payload containing the discovered resources.
   * @returns An object detailing the total number of resource records inserted or updated.
   */
  public async pushResources(payload: PushResourceBody): Promise<CountResponseDto> {
    const now = new Date();

    const inputs: CreateResourceRecordInput[] = payload.resources.map((r) => ({
      cloudAccountId: payload.cloudAccountId,
      provider: payload.provider,
      resourceType: r.resourceType,
      resourceId: r.resourceId,
      region: r.region,
      name: r.name ?? undefined,
      status: r.status,
      tags: r.tags,
      metadata: r.metadata,
      firstSeenAt: now,
      lastSeenAt: now,
    }));

    const count = await this.uow.transaction(async () => {
      return this.uow.repositories.resourceRecords.bulkCreate(inputs);
    });

    return { count };
  }

  /**
   * Marks a batch of tracked cloud resources as deleted, typically invoked when
   * resources are no longer detected during a synchronization pass.
   *
   * @param cloudAccountId - The unique identifier of the target cloud account.
   * @param resourceIds - An array of external provider resource identifiers to flag.
   * @returns An object detailing the total number of resources flagged.
   */
  public async markDeleted(body: MarkDeletedBody): Promise<CountResponseDto> {
    const count = await this.uow.transaction(async () => {
      return this.uow.repositories.resourceRecords.markDeleted(
        body.cloudAccountId,
        body.resourceIds,
        new Date(),
      );
    });

    return { count };
  }

  /**
   * Retrieves the most recent configuration state for all resources matching the provided filters.
   *
   * @param filters - The criteria isolating the specific active resources.
   * @returns An array mapping the raw current resource models to data transfer objects.
   */
  public async findLatest(scope: ResourceQueryScope, query: ResourceRecordFilters): Promise<LatestResourceSnapshotDto[]> {
    const { cloudAccountIds } = query;
    const filters: ResourceRecordFilters = {
      ...query,
      cloudAccountIds: cloudAccountIds?.length ? cloudAccountIds : scope.cloudAccountIds,
    };
    
    const rows = await this.uow.repositories.resourceRecords.findLatest(filters);

    return rows.map(toLatestResourceSnapshotDto);
  }

  /**
   * Retrieves a chronological sequence of configuration states for a specific resource,
   * enabling audit and drift analysis.
   *
   * @param cloudAccountId - The specific host cloud account identifier.
   * @param resourceId - The provider-specific identifier of the resource.
   * @param limit - Maximum historical records to return.
   * @returns An array mapping historical states to data transfer objects.
   * @throws {NotFoundError} Thrown if the resource has no recorded history.
   */
  public async getHistory(
    scope: ResourceQueryScope,
    resourceId: string,
    query: ResourceHistoryQuery,
  ): Promise<ResourceRecordDto[]> {
    const cloudAccountId = query.cloudAccountId;
    if (cloudAccountId && !scope.cloudAccountIds.includes(cloudAccountId)) {
      throw new NotFoundError('No history found for this resource');
    }

    const rows = await this.uow.repositories.resourceRecords.findHistory(
      cloudAccountId,
      resourceId,
      query.limit,
    );

    if (rows.length === 0) {
      throw new NotFoundError('No history found for this resource');
    }

    return rows.map(toResourceRecordDto);
  }
}
