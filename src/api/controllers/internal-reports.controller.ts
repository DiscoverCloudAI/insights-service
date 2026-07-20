/**
 * @file internal-reports.controller.ts
 * @description Internal completion hook for the report-generation worker.
 * Kept separate from the public ReportController per the routing note:
 * PATCH on a report's terminal status is a job callback, not a user action.
 */

import { IdParam, UpdateReportBody } from '@api/schemas';
import { ReportService } from '@application/services/report.service';
import { getValidatedBody, getValidatedParams, success } from '@discover-cloud/shared';
import { Request, Response } from 'express';

/**
 * Controller strictly reserved for the background report-generation worker.
 * Provides a webhook for the asynchronous worker to transition a report's
 * status (e.g., to COMPLETED or FAILED) once generation concludes.
 */
export class InternalReportsController {
  constructor(private readonly reportService: ReportService) {}

  /**
   * PATCH /internal/reports/:id
   *
   * Mutates the state and metadata (like the generated file URL) of a specific report.
   *
   * @param req - Express request object containing the updated report parameters.
   * @param res - Express response object.
   */
  public update = async (req: Request, res: Response): Promise<void> => {
    const { id } = getValidatedParams<IdParam>(req);
    const body = getValidatedBody<UpdateReportBody>(req);

    const report = await this.reportService.update(id, body);

    success(res, req, report);
  };
}

