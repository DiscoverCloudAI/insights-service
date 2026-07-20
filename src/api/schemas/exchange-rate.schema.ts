import { z } from 'zod';

export const ExchangeRateLatestQuerySchema = z.object({
  fromCurrency: z.string().length(3),
  toCurrency: z.string().length(3),
});
export type ExchangeRateLatestQuery = z.infer<typeof ExchangeRateLatestQuerySchema>;

export const PushExchangeRatesBodySchema = z.object({
  rates: z
    .array(
      z.object({
        fromCurrency: z.string().length(3),
        toCurrency: z.string().length(3),
        rate: z.number().positive(),
        source: z.string().optional(),
        effectiveDate: z.coerce.date(),
      }),
    )
    .min(1)
    .max(1000),
});
export type PushExchangeRatesBody = z.infer<typeof PushExchangeRatesBodySchema>;


