/**
 * @file ingestion-snapshot.controller.ts
 * @description Public read handler for sync-run history.
 */

import { IngestionSnapshotsQuery } from '@api/schemas';
import { IngestionSnapshotService } from '@application/services/ingestion-snapshot.service';
import { getValidatedQuery, success } from '@discover-cloud/shared';
import { Request, Response } from 'express';

/**
 * Controller providing read-only access to historical cloud synchronization batches.
 * Allows users to review exactly when billing telemetry was successfully pulled
 * from their upstream cloud providers.
 */
export class IngestionSnapshotController {
  constructor(private readonly ingestionSnapshotService: IngestionSnapshotService) {}

  /**
   * GET /ingestion-snapshots
   *
   * Retrieves a paginated sequence of successfully completed sync runs,
   * filterable by the overarching workspace boundary or a specific cloud account.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public list = async (req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<IngestionSnapshotsQuery>(req);
    const result = await this.ingestionSnapshotService.list(req.visibilityScope!, query);

    success(res, req, result);
  };
}

