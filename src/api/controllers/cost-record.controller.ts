/**
 * @file cost-record.controller.ts
 * @description Public read handlers for cost analytics.
 */

import { CostRecordsQuery, CostSummaryQuery, CostTimeSeriesQuery } from '@api/schemas';
import { CostRecordService } from '@application/services/cost-record.service';
import { getValidatedQuery, success } from '@discover-cloud/shared';
import { Request, Response } from 'express';

/**
 * Controller exposing aggregated financial analytics and granular cost breakdowns.
 * Interfaces directly with the normalized billing telemetry stored in the data warehouse.
 */
export class CostRecordController {
  constructor(private readonly costRecordService: CostRecordService) {}

  /**
   * GET /cost-records
   *
   * Retrieves a paginated sequence of granular, un-aggregated line-item cost records
   * exactly as they were ingested from the cloud provider billing files.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public list = async (req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<CostRecordsQuery>(req);
    const result = await this.costRecordService.list(req.visibilityScope!, query);

    success(res, req, result);
  };

  /**
   * GET /cost-records/summary
   *
   * Computes a high-level aggregate sum of costs over a specific time window,
   * converting diverse cloud currencies into the platform's standardized base currency.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public getSummary = async (req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<CostSummaryQuery>(req);
    const result = await this.costRecordService.getSummary(req.visibilityScope!, query);

    success(res, req, result);
  };

  /**
   * GET /cost-records/time-series
   *
   * Generates grouped, chronological data structures specifically shaped for rendering
   * financial charts (e.g., cost grouped by service per day over the last 30 days).
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public getTimeSeries = async (req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<CostTimeSeriesQuery>(req);
    const result = await this.costRecordService.getTimeSeries(req.visibilityScope!, query);

    success(res, req, result);
  };
}

