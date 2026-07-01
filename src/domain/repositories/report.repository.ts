import {
  CreateReportInput,
  Report,
  ReportFilters,
  UpdateReportInput,
} from '../models/report.model';

export interface IReportRepository {
  create(input: CreateReportInput): Promise<Report>;

  findMany(filters: ReportFilters, limit?: number, offset?: number): Promise<Report[]>;
  count(filters: ReportFilters): Promise<number>;

  findById(id: string): Promise<Report | null>;

  update(id: string, input: UpdateReportInput): Promise<Report>;

  // Find reports past their expiresAt that haven't been cleaned yet
  findExpired(): Promise<Report[]>;

  deleteByCloudAccount(cloudAccountId: string): Promise<number>;
}
