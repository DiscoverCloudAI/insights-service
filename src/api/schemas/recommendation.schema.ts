import { z } from 'zod';
import {
  CloudProvider,
  RecommendationCategory,
  RecommendationStatus,
  Severity,
} from '@discover-cloud/shared';
import { PaginationQuerySchema } from './common.schema';

export const RecommendationsQuerySchema = PaginationQuerySchema.extend({
  workspaceId: z.uuid(),
  cloudAccountId: z.uuid().optional(),
  provider: z.enum(CloudProvider).optional(),
  category: z.enum(RecommendationCategory).optional(),
  severity: z.enum(Severity).optional(),
  status: z.enum(RecommendationStatus).optional(),
  resourceId: z.string().optional(),
});
export type RecommendationsQuery = z.infer<typeof RecommendationsQuerySchema>;

export const UpdateRecommendationBodySchema = z.object({
  status: z.enum(RecommendationStatus),
});
export type UpdateRecommendationBody = z.infer<typeof UpdateRecommendationBodySchema>;

export const PushRecommendationsBodySchema = z.object({
  workspaceId: z.uuid(),
  cloudAccountId: z.uuid(),
  provider: z.enum(CloudProvider),
  recommendations: z
    .array(
      z.object({
        resourceId: z.string().optional(),
        resourceType: z.string().optional(),
        category: z.enum(RecommendationCategory),
        severity: z.enum(Severity).optional(),
        title: z.string().min(1),
        description: z.string().min(1),
        estimatedSaving: z.number().optional(),
        estimatedSavingCurrency: z.string().length(3).optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
        expiresAt: z.coerce.date().optional(),
      }),
    )
    .min(1)
    .max(500),
});
export type PushRecommendationsBody = z.infer<typeof PushRecommendationsBodySchema>;

export const MarkStaleBodySchema = z.object({
  cloudAccountId: z.uuid(),
  resourceId: z.string().min(1),
});
export type MarkStaleBody = z.infer<typeof MarkStaleBodySchema>;
