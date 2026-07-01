import {
  IAlertRepository,
  IBudgetSnapshotRepository,
  ICostRecordRepository,
  IExchangeRateRepository, // ← add
  IIngestionSnapshotRepository,
  IRecommendationRepository,
  IReportRepository,
  IResourceEventRepository,
  IResourceRecordRepository,
} from './repositories';

export interface IRepositoryContext {
  alerts: IAlertRepository;
  budgetSnapshots: IBudgetSnapshotRepository;
  costRecords: ICostRecordRepository;
  exchangeRates: IExchangeRateRepository; // ← add
  ingestionSnapshots: IIngestionSnapshotRepository;
  recommendations: IRecommendationRepository;
  reports: IReportRepository;
  resourceEvents: IResourceEventRepository;
  resourceRecords: IResourceRecordRepository;
}

export interface TransactionOptions {
  isolationLevel?: 'ReadUncommitted' | 'ReadCommitted' | 'RepeatableRead' | 'Serializable';
}

export interface IUnitOfWork {
  readonly repositories: IRepositoryContext;
  transaction<T>(work: () => Promise<T>, options?: TransactionOptions): Promise<T>;
}
