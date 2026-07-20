/**
 * @file resource-record.controller.ts
 * @description Public read handlers for resource inventory.
 */

import { ResourceHistoryQuery, ResourceIdParam, ResourceLatestQuery } from '@api/schemas';
import { ResourceRecordService } from '@application/services/resource-record.service';
import { getValidatedParams, getValidatedQuery, success } from '@discover-cloud/shared';
import { Request, Response } from 'express';

/**
 * Controller administrating access to the synchronized cloud resource inventory.
 * Exposes endpoints for tracking the current deployment state of infrastructure.
 */
export class ResourceRecordController {
  constructor(private readonly resourceRecordService: ResourceRecordService) {}

  /**
   * GET /resource-records/latest
   *
   * Retrieves the most recently observed state vectors for all active cloud resources
   * matching the specified filter criteria (e.g., all EC2 instances in an account).
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public findLatest = async (req: Request, res: Response): Promise<void> => {
    const filters = getValidatedQuery<ResourceLatestQuery>(req);
    const result = await this.resourceRecordService.findLatest(req.visibilityScope!, filters);

    success(res, req, { result });
  };

  /**
   * GET /resource-records/:id/history
   *
   * Retrieves the historical state mutations of a single specific cloud resource,
   * ordered chronologically.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public getHistory = async (req: Request, res: Response): Promise<void> => {
    const { id } = getValidatedParams<ResourceIdParam>(req);
    const query = getValidatedQuery<ResourceHistoryQuery>(req);

    const result = await this.resourceRecordService.getHistory(req.visibilityScope!, id, query);

    success(res, req, { result });
  };
}

