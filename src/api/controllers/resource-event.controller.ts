/**
 * @file resource-event.controller.ts
 * @description Public read handler for resource change events.
 */

import { ResourceEventsQuery } from '@api/schemas';
import { ResourceEventService } from '@application/services/resource-event.service';
import { getValidatedQuery, success } from '@discover-cloud/shared';
import { Request, Response } from 'express';

/**
 * Controller exposing the immutable chronological ledger of cloud resource lifecycle events.
 * Allows users to track scale-ups, migrations, and structural changes over time.
 */
export class ResourceEventController {
  constructor(private readonly resourceEventService: ResourceEventService) {}

  /**
   * GET /resource-events
   *
   * Retrieves a paginated history of system events isolated to a specific cloud account
   * or a precise individual cloud resource ID.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public list = async (req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<ResourceEventsQuery>(req);
    const result = await this.resourceEventService.list(req.visibilityScope!, query);

    success(res, req, result);
  };
}

