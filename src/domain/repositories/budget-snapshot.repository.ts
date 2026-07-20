import {
  BudgetSnapshot,
  BudgetSnapshotFilters,
  CreateBudgetSnapshotInput,
} from '../models/budget-snapshot.model';

export interface IBudgetSnapshotRepository {
  create(input: CreateBudgetSnapshotInput): Promise<BudgetSnapshot>;

  bulkCreate(inputs: CreateBudgetSnapshotInput[]): Promise<number>;

  findMany(
    filters: BudgetSnapshotFilters,
    limit?: number,
    offset?: number,
  ): Promise<BudgetSnapshot[]>;
  count(filters: BudgetSnapshotFilters): Promise<number>;

  findById(id: string): Promise<BudgetSnapshot | null>;

  // Latest snapshot per budget name per cloud account
  findLatest(filters: BudgetSnapshotFilters): Promise<BudgetSnapshot[]>;

  // Budgets currently in WARNING or EXCEEDED status
  findBreached(cloudAccountIds: string[]): Promise<BudgetSnapshot[]>;

  deleteByCloudAccount(cloudAccountId: string): Promise<number>;
}
