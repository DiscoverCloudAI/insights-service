/**
 * @file report.controller.ts
 * @description Public handlers for report enqueueing and listing.
 * (Status-update is handled by InternalReportsController.)
 */

import { CreateReportBody, ReportsQuery } from '@api/schemas';
import { ReportService } from '@application/services/report.service';
import {
  getUserContext,
  getValidatedBody,
  getValidatedQuery,
  success,
} from '@discover-cloud/shared';
import { Request, Response } from 'express';

/**
 * Controller administrating the lifecycle of asynchronous data exports and PDF reports.
 * Allows users to request heavy analytical reports that execute in background workers.
 */
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  /**
   * POST /reports
   *
   * Enqueues a new asynchronous report generation job. Records the requesting user
   * and immediately returns the PENDING job state.
   *
   * @param req - Express request object containing the report configuration.
   * @param res - Express response object.
   */
  public create = async (req: Request, res: Response): Promise<void> => {
    const { accountId } = getUserContext(req);
    const body = getValidatedBody<CreateReportBody>(req);

    const report = await this.reportService.create({
      ...body,
      generatedBy: accountId,
    });

    success(res, req, report, 201);
  };

  /**
   * GET /reports
   *
   * Retrieves a paginated history of reports requested within the workspace,
   * including their current generation status and download URLs if completed.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public list = async (req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<ReportsQuery>(req);
    const result = await this.reportService.list(req.visibilityScope!, query);

    success(res, req, result);
  };
}

