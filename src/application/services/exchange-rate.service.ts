/**
 * @file exchange-rate.service.ts
 * @description Application service for FX rate ingestion and lookup.
 */

import { NotFoundError, CountResponseDto, ExchangeRateDto } from '@discover-cloud/shared';
import { PushExchangeRatesBody as ExchangeRatesInput, ExchangeRateLatestQuery } from '@api/schemas';
import { IUnitOfWork } from '@domain/unit-of-work';
import { toExchangeRateDto } from '../mappers/dto.mappers';

/**
 * Application service managing the ingestion, normalization, and retrieval
 * of foreign exchange (FX) rates required for multi-currency cost aggregations.
 */
export class ExchangeRateService {
  constructor(private readonly uow: IUnitOfWork) {}

  /**
   * Bulk persists an array of updated exchange rates retrieved from an external
   * financial data provider. Upserts automatically to maintain the latest metrics.
   *
   * @param inputs - Array of structured exchange rate payloads.
   * @returns An object detailing the total count of rates successfully processed.
   */
  public async pushRates(body: ExchangeRatesInput): Promise<CountResponseDto> {
    const count = await this.uow.transaction(async () => {
      return this.uow.repositories.exchangeRates.bulkUpsert(body.rates);
    });

    return { count };
  }

  /**
   * Retrieves the most recently recorded exchange multiplier for a specific currency pair.
   *
   * @param fromCurrency - The base currency code (e.g., 'USD').
   * @param toCurrency - The target currency code (e.g., 'EUR').
   * @returns The mapped exchange rate data transfer object.
   * @throws {NotFoundError} Thrown if no active rate exists for the requested pair.
   */
  public async findLatest(query: ExchangeRateLatestQuery): Promise<ExchangeRateDto> {
    const rate = await this.uow.repositories.exchangeRates.findLatest(
      query.fromCurrency,
      query.toCurrency,
    );

    if (!rate) {
      throw new NotFoundError('No exchange rate found for this currency pair');
    }

    return toExchangeRateDto(rate);
  }
}
