import {
  CreateExchangeRateInput,
  ExchangeRate,
  ExchangeRateFilters,
} from '../models/exchange-rate.model';

export interface IExchangeRateRepository {
  upsert(input: CreateExchangeRateInput): Promise<ExchangeRate>;

  bulkUpsert(inputs: CreateExchangeRateInput[]): Promise<number>;

  findMany(filters: ExchangeRateFilters, limit?: number, offset?: number): Promise<ExchangeRate[]>;
  count(filters: ExchangeRateFilters): Promise<number>;

  findById(id: string): Promise<ExchangeRate | null>;

  // Most recent rate for a given pair
  findLatest(fromCurrency: string, toCurrency: string): Promise<ExchangeRate | null>;

  // Best rate on or before a given date — for historical cost conversion
  findAtDate(fromCurrency: string, toCurrency: string, date: Date): Promise<ExchangeRate | null>;
}
