import {
  CostRecord,
  CostRecordFilters,
  CostSummary,
  CreateCostRecordInput,
} from '../models/cost-record.model';

export interface ICostRecordRepository {
  create(input: CreateCostRecordInput): Promise<CostRecord>;

  // Upsert many — skips duplicates on the natural unique key
  bulkUpsert(inputs: CreateCostRecordInput[]): Promise<number>;

  findMany(filters: CostRecordFilters, limit?: number, offset?: number): Promise<CostRecord[]>;
  count(filters: CostRecordFilters): Promise<number>;

  findById(id: string): Promise<CostRecord | null>;

  // Total spend aggregated by service, region, and provider
  getSummary(filters: CostRecordFilters): Promise<CostSummary>;

  // Cost over time — grouped by day/week/month depending on range
  getTimeSeries(
    filters: CostRecordFilters,
    groupBy: 'day' | 'week' | 'month',
  ): Promise<{ period: Date; amount: number }[]>;

  deleteByCloudAccount(cloudAccountId: string): Promise<number>;
}
