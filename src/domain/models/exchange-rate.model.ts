/**
 * @file exchange-rate.model.ts
 * @description Domain models for currency exchange rates.
 */

/**
 * Represents an exchange rate mapping between two currencies at a specific date.
 */
export interface ExchangeRate {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  source: string;
  effectiveDate: Date;
  createdAt: Date;
}

/**
 * Payload to insert a new exchange rate entry.
 */
export interface CreateExchangeRateInput {
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  source?: string; // e.g. 'ECB', 'OPEN_EXCHANGE_RATES', 'MANUAL'
  effectiveDate: Date;
}

/**
 * Filter criteria for resolving exchange rates.
 */
export interface ExchangeRateFilters {
  fromCurrency?: string;
  toCurrency?: string;
  source?: string;
  from?: Date; // effectiveDate >=
  to?: Date; // effectiveDate <=
}
