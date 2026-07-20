import { Request, Response, NextFunction } from 'express';
import { VisibilityScopeService } from '@application/services/visibility-scope.service';

/**
 * Express middleware that resolves the ResourceQueryScope for the current request
 * if a workspaceId is present, caching it in req.visibilityScope so downstream
 * services can avoid repeated database queries.
 */
export const createResolveVisibilityMiddleware = (visibilityScopeService: VisibilityScopeService) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const workspaceId = req.query.workspaceId || req.params.workspaceId || req.body?.workspaceId;
      
      if (workspaceId && typeof workspaceId === 'string') {
        req.visibilityScope = await visibilityScopeService.resolveResourceQueryScope(workspaceId);
      }
      
      next();
    } catch (err) {
      next(err);
    }
  };
};
