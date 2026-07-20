/**
 * @file recommendation.controller.ts
 * @description Public handlers for recommendation listing and apply/dismiss.
 */

import { IdParam, RecommendationsQuery, UpdateRecommendationBody } from '@api/schemas';
import { RecommendationService } from '@application/services/recommendation.service';
import {
  getUserContext,
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery,
  success,
} from '@discover-cloud/shared';
import { Request, Response } from 'express';

/**
 * Controller exposing actionable cloud optimization recommendations.
 * Allows users to review cost-saving opportunities and manually mark them
 * as APPLIED or DISMISSED.
 */
export class RecommendationController {
  constructor(private readonly recommendationService: RecommendationService) {}

  /**
   * GET /recommendations
   *
   * Retrieves a paginated sequence of active optimization recommendations,
   * filterable by workspace, priority, or targeted cloud account.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public list = async (req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<RecommendationsQuery>(req);
    const result = await this.recommendationService.list(req.visibilityScope!, query);

    success(res, req, result);
  };

  /**
   * PATCH /recommendations/:id
   *
   * Mutates the state of a recommendation (e.g., APPLIED, DISMISSED).
   * Records the acting user's ID for accountability and audit tracing.
   *
   * @param req - Express request object.
   * @param res - Express response object.
   */
  public updateStatus = async (req: Request, res: Response): Promise<void> => {
    const { accountId } = getUserContext(req);
    const { id } = getValidatedParams<IdParam>(req);
    const body = getValidatedBody<UpdateRecommendationBody>(req);

    const result = await this.recommendationService.updateStatus(id, body, accountId);

    success(res, req, result);
  };
}

