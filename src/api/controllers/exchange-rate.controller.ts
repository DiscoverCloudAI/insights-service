/**
 * @file exchange-rate.controller.ts
 * @description Public read handler for FX rate display.
 */

import { ExchangeRateLatestQuery } from '@api/schemas';
import { ExchangeRateService } from '@application/services/exchange-rate.service';
import { getValidatedQuery, success } from '@discover-cloud/shared';
import { Request, Response } from 'express';

/**
 * Controller providing read-only access to the platform's internal currency
 * exchange rate ledger. Used by frontend clients to dynamically render costs
 * in the user's localized currency.
 */
export class ExchangeRateController {
  constructor(private readonly exchangeRateService: ExchangeRateService) {}

  /**
   * GET /exchange-rates/latest
   *
   * Retrieves the most recently synchronized foreign exchange (FX) conversion rate
   * between two specified fiat currencies.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public findLatest = async (req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<ExchangeRateLatestQuery>(req);
    const rate = await this.exchangeRateService.findLatest(query);

    success(res, req, rate);
  };
}

