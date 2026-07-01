/**
 * @file exchange-rate.prisma-repo.ts
 * @description Prisma implementation of the ExchangeRateRepository.
 */

import { CreateExchangeRateInput, ExchangeRate, ExchangeRateFilters } from '@domain/models';
import { IExchangeRateRepository } from '@domain/repositories';
import { PrismaDbClient } from '../prisma-client';
import { withTranslatedPrismaError } from '../prisma-error-utils';
import { mapExchangeRate } from '../prisma.mappers';

/**
 * Prisma database repository implementation for Financial Exchange Rates.
 * Handles the historical and current-state tracking of currency conversion
 * rates used to normalize multi-cloud cost reporting into a single base currency.
 */
export class ExchangeRatePrismaRepository implements IExchangeRateRepository {
  constructor(private readonly db: PrismaDbClient) {}

  // ─── Write Operations ────────────────────────────────────────────────────────

  /**
   * Intelligently inserts or updates an exchange rate for a specific date.
   * If a rate already exists for the given currency pair on that effective date,
   * it overwrites it; otherwise, it creates a new record.
   *
   * @param input - The payload defining the currency pair, rate, and effective date.
   * @returns The fully instantiated or updated ExchangeRate domain entity.
   */
  public upsert = async (input: CreateExchangeRateInput): Promise<ExchangeRate> => {
    return withTranslatedPrismaError('ExchangeRate', async () => {
      const row = await this.db.exchangeRate.upsert({
        where: {
          fromCurrency_toCurrency_effectiveDate: {
            fromCurrency: input.fromCurrency,
            toCurrency: input.toCurrency,
            effectiveDate: input.effectiveDate,
          },
        },
        update: {
          rate: input.rate,
          source: input.source ?? 'MANUAL',
        },
        create: {
          fromCurrency: input.fromCurrency,
          toCurrency: input.toCurrency,
          rate: input.rate,
          source: input.source ?? 'MANUAL',
          effectiveDate: input.effectiveDate,
        },
      });

      return mapExchangeRate(row);
    });
  };

  /**
   * High-throughput bulk upsert ingestion of multiple exchange rates.
   * Heavily utilized by background cron jobs syncing with external financial APIs.
   *
   * @param inputs - An array of exchange rate payloads to ingest.
   * @returns The total numerical count of records successfully processed.
   */
  public bulkUpsert = async (inputs: CreateExchangeRateInput[]): Promise<number> => {
    if (inputs.length === 0) {
      return 0;
    }

    return withTranslatedPrismaError('ExchangeRate', async () => {
      // Run in chunks to avoid overwhelming the connection pool
      const CHUNK = 500;
      let count = 0;

      for (let i = 0; i < inputs.length; i += CHUNK) {
        const chunk = inputs.slice(i, i + CHUNK);

        await Promise.all(
          chunk.map((input) => {
            return this.upsert(input);
          }),
        );
        count += chunk.length;
      }

      return count;
    });
  };

  // ─── Read Operations ─────────────────────────────────────────────────────────

  /**
   * Executes a paginated query returning exchange rates matching a filter schema.
   *
   * @param filters - The dynamic parameters used to restrict the result set.
   * @param limit - Maximum numerical boundary for records returned.
   * @param offset - Pagination cursor denoting where to begin extraction.
   * @returns A sorted array containing matching ExchangeRate entities.
   */
  public findMany = async (
    filters: ExchangeRateFilters,
    limit = 100,
    offset = 0,
  ): Promise<ExchangeRate[]> => {
    const rows = await this.db.exchangeRate.findMany({
      where: this.buildWhere(filters),
      orderBy: { effectiveDate: 'desc' },
      take: limit,
      skip: offset,
    });

    return rows.map((row) => {
      return mapExchangeRate(row);
    });
  };

  /**
   * Calculates the total volume of exchange rates matching specific filters.
   *
   * @param filters - The dynamic parameters used to calculate the subset.
   * @returns The absolute count of matching rates.
   */
  public count = async (filters: ExchangeRateFilters): Promise<number> => {
    return this.db.exchangeRate.count({ where: this.buildWhere(filters) });
  };

  /**
   * Retrieves an exchange rate strictly by its internal database ID.
   *
   * @param id - The unique internal identifier.
   * @returns The resolved ExchangeRate entity, or null if undiscovered.
   */
  public findById = async (id: string): Promise<ExchangeRate | null> => {
    const row = await this.db.exchangeRate.findUnique({ where: { id } });

    if (row) {
      return mapExchangeRate(row);
    }

    return null;
  };

  /**
   * Retrieves the absolute most recent exchange rate for a specific currency pair.
   * Crucial for real-time cost estimations.
   *
   * @param fromCurrency - The base source currency code (e.g., USD).
   * @param toCurrency - The target destination currency code (e.g., EUR).
   * @returns The most recent matching ExchangeRate entity, or null.
   */
  public findLatest = async (
    fromCurrency: string,
    toCurrency: string,
  ): Promise<ExchangeRate | null> => {
    const row = await this.db.exchangeRate.findFirst({
      where: { fromCurrency, toCurrency },
      orderBy: { effectiveDate: 'desc' },
    });

    if (row) {
      return mapExchangeRate(row);
    }

    return null;
  };

  /**
   * Retrieves the 'as-of' exchange rate that was actively valid on a specific
   * historical date. Required to accurately normalize historical billing data
   * using the conversion rates of that era.
   *
   * @param fromCurrency - The base source currency code (e.g., USD).
   * @param toCurrency - The target destination currency code (e.g., EUR).
   * @param date - The target historical timestamp.
   * @returns The active ExchangeRate entity at that time, or null.
   */
  public findAtDate = async (
    fromCurrency: string,
    toCurrency: string,
    date: Date,
  ): Promise<ExchangeRate | null> => {
    // Best rate on or before the requested date — classic "as-of" lookup
    const row = await this.db.exchangeRate.findFirst({
      where: {
        fromCurrency,
        toCurrency,
        effectiveDate: { lte: date },
      },
      orderBy: { effectiveDate: 'desc' },
    });

    if (row) {
      return mapExchangeRate(row);
    }

    return null;
  };

  // ─── Private Helpers ─────────────────────────────────────────────────────────

  /**
   * Constructs the deep Prisma `where` clause used extensively in read operations.
   *
   * @param filters - The domain-level filter schema.
   * @returns The constructed Prisma query object.
   */
  private buildWhere = (filters: ExchangeRateFilters) => {
    return {
      ...(filters.fromCurrency && { fromCurrency: filters.fromCurrency }),
      ...(filters.toCurrency && { toCurrency: filters.toCurrency }),
      ...(filters.source && { source: filters.source }),
      ...((filters.from || filters.to) && {
        effectiveDate: {
          ...(filters.from && { gte: filters.from }),
          ...(filters.to && { lte: filters.to }),
        },
      }),
    };
  };
}
