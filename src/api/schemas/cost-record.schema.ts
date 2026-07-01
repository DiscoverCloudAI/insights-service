import { z } from 'zod';
import { CloudProvider, TimeGrouping } from '@discover-cloud/shared';
import { PaginationQuerySchema, WorkspaceScopedQuerySchema } from './common.schema';

export const CostRecordsQuerySchema = PaginationQuerySchema.extend({
  workspaceId: z.uuid(),
  cloudAccountId: z.uuid().optional(),
  provider: z.enum(CloudProvider).optional(),
  service: z.string().optional(),
  region: z.string().optional(),
  resourceId: z.string().optional(),
  periodStart: z.coerce.date().optional(),
  periodEnd: z.coerce.date().optional(),
});
export type CostRecordsQuery = z.infer<typeof CostRecordsQuerySchema>;

export const CostSummaryQuerySchema = WorkspaceScopedQuerySchema.extend({
  cloudAccountId: z.uuid().optional(),
  provider: z.enum(CloudProvider).optional(),
  service: z.string().optional(),
  region: z.string().optional(),
  periodStart: z.coerce.date().optional(),
  periodEnd: z.coerce.date().optional(),
});
export type CostSummaryQuery = z.infer<typeof CostSummaryQuerySchema>;

export const CostTimeSeriesQuerySchema = CostSummaryQuerySchema.extend({
  groupBy: z.enum(TimeGrouping).default(TimeGrouping.DAY),
});
export type CostTimeSeriesQuery = z.infer<typeof CostTimeSeriesQuerySchema>;

export const PushCostBodySchema = z.object({
  cloudAccountId: z.uuid(),
  workspaceId: z.uuid(),
  provider: z.enum(CloudProvider),
  costs: z
    .array(
      z.object({
        service: z.string().min(1),
        region: z.string().min(1),
        amount: z.number(),
        currency: z.string().length(3),
        usageType: z.string().min(1),
        periodStart: z.coerce.date(),
        periodEnd: z.coerce.date(),
        resourceId: z.string().optional(),
        tags: z.record(z.string(), z.string()).optional(),
      }),
    )
    .min(1)
    .max(1000),
});
export type PushCostBody = z.infer<typeof PushCostBodySchema>;
