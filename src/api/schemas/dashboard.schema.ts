import { z } from 'zod';
import { WorkspaceScopedQuerySchema } from './common.schema';

export const DashboardSummaryQuerySchema = WorkspaceScopedQuerySchema.extend({
  cloudAccountId: z.uuid().optional(),
});
export type DashboardSummaryQuery = z.infer<typeof DashboardSummaryQuerySchema>;


