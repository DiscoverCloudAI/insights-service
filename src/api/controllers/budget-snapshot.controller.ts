/**
 * @file budget-snapshot.controller.ts
 * @description Public read handlers for budget tracking.
 */

import { BudgetBreachedQuery, BudgetLatestQuery } from '@api/schemas';
import { BudgetSnapshotService } from '@application/services/budget-snapshot.service';
import { getValidatedQuery, success } from '@discover-cloud/shared';
import { Request, Response } from 'express';

/**
 * Controller exposing the state of financial budgets configured by users.
 * Allows frontend clients to query current budget consumption and immediately
 * isolate actively breaching constraints.
 */
export class BudgetSnapshotController {
  constructor(private readonly budgetSnapshotService: BudgetSnapshotService) {}

  /**
   * GET /budget-snapshots/latest
   *
   * Retrieves the most recently calculated financial snapshots for the given filters
   * (e.g., all budgets within a specific workspace).
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public findLatest = async (req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<BudgetLatestQuery>(req);
    const result = await this.budgetSnapshotService.findLatest(query);

    success(res, req, result);
  };

  /**
   * GET /budget-snapshots/breached
   *
   * Retrieves exclusively the subset of budget snapshots within a workspace
   * that have exceeded their configured alerting thresholds.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public findBreached = async (req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<BudgetBreachedQuery>(req);
    const records = await this.budgetSnapshotService.findBreached(req.visibilityScope!, query);

    success(res, req, records);
  };
}

