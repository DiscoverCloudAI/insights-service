import { z } from 'zod';
import { WorkspaceScopedQuerySchema } from './common.schema';

export const IngestionSnapshotsQuerySchema = WorkspaceScopedQuerySchema.extend({
    cloudAccountId: z.uuid().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  });
export type IngestionSnapshotsQuery = z.infer<typeof IngestionSnapshotsQuerySchema>;

export const CreateIngestionSnapshotBodySchema = z.object({
  cloudAccountId: z.uuid(),
  syncJobId: z.uuid(),
  resourcesFound: z.number().int().nonnegative().optional(),
  resourcesAdded: z.number().int().nonnegative().optional(),
  resourcesUpdated: z.number().int().nonnegative().optional(),
  resourcesRemoved: z.number().int().nonnegative().optional(),
  costRecordsImported: z.number().int().nonnegative().optional(),
  budgetsImported: z.number().int().nonnegative().optional(),
  durationMs: z.number().int().nonnegative().optional(),
});
export type CreateIngestionSnapshotBody = z.infer<typeof CreateIngestionSnapshotBodySchema>;


