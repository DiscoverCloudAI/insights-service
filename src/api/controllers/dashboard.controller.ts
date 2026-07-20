/**
 * @file dashboard.controller.ts
 * @description Public read handler for the dashboard summary widget.
 */

import { DashboardSummaryQuery } from '@api/schemas';
import { DashboardService } from '@application/services/dashboard.service';
import { getValidatedQuery, success } from '@discover-cloud/shared';
import { Request, Response } from 'express';

/**
 * Controller providing a highly optimized, read-only aggregate of critical platform metrics.
 * Intended to be called precisely once during the initial load of the user's dashboard UI.
 */
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  /**
   * GET /dashboard/summary
   *
   * Retrieves a pre-computed "glanceable" summary containing high-level cost totals,
   * active anomaly counts, and potential savings via recommendations.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public getSummary = async (req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<DashboardSummaryQuery>(req);
    const summary = await this.dashboardService.getSummary(req.visibilityScope!, query);

    success(res, req, summary);
  };
}

