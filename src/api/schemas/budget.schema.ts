import { z } from 'zod';
import { BudgetPeriod, BudgetStatus, CloudProvider } from '@discover-cloud/shared';
import { WorkspaceScopedQuerySchema } from './common.schema';

export const BudgetLatestQuerySchema = WorkspaceScopedQuerySchema.extend({
  cloudAccountId: z.uuid().optional(),
  provider: z.enum(CloudProvider).optional(),
  status: z.enum(BudgetStatus).optional(),
  period: z.enum(BudgetPeriod).optional(),
});
export type BudgetLatestQuery = z.infer<typeof BudgetLatestQuerySchema>;

export const BudgetBreachedQuerySchema = WorkspaceScopedQuerySchema;
export type BudgetBreachedQuery = z.infer<typeof BudgetBreachedQuerySchema>;

export const PushBudgetBodySchema = z.object({
  workspaceId: z.uuid(),
  cloudAccountId: z.uuid(),
  provider: z.enum(CloudProvider),
  budgets: z
    .array(
      z.object({
        name: z.string().min(1),
        limitAmount: z.number().nonnegative(),
        currency: z.string().length(3),
        actualSpend: z.number().nonnegative(),
        forecastSpend: z.number().nonnegative(),
        period: z.enum(BudgetPeriod),
        status: z.enum(BudgetStatus).optional(),
      }),
    )
    .min(1)
    .max(500),
});
export type PushBudgetBody = z.infer<typeof PushBudgetBodySchema>;


