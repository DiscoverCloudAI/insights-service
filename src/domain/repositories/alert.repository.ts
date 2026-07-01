import { Alert, AlertFilters, CreateAlertInput, UpdateAlertInput } from '../models/alert.model';

export interface IAlertRepository {
  create(input: CreateAlertInput): Promise<Alert>;

  findMany(filters: AlertFilters, limit?: number, offset?: number): Promise<Alert[]>;
  count(filters: AlertFilters): Promise<number>;

  findById(id: string): Promise<Alert | null>;

  update(id: string, input: UpdateAlertInput): Promise<Alert>;

  // Bulk resolve all open alerts for a cloud account (e.g. on account deletion)
  resolveByCloudAccount(cloudAccountId: string, resolvedBy: string): Promise<number>;

  deleteByCloudAccount(cloudAccountId: string): Promise<number>;
}
