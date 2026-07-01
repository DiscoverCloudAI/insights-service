import {
  CreateResourceEventInput,
  ResourceEvent,
  ResourceEventFilters,
} from '../models/resource-event.model';

export interface IResourceEventRepository {
  create(input: CreateResourceEventInput): Promise<ResourceEvent>;

  bulkCreate(inputs: CreateResourceEventInput[]): Promise<number>;

  findMany(
    filters: ResourceEventFilters,
    limit?: number,
    offset?: number,
  ): Promise<ResourceEvent[]>;
  count(filters: ResourceEventFilters): Promise<number>;

  findById(id: string): Promise<ResourceEvent | null>;

  deleteByCloudAccount(cloudAccountId: string): Promise<number>;
}
