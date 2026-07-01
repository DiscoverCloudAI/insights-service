import { z } from 'zod';
import { CloudProvider } from '@discover-cloud/shared';
import { PaginationQuerySchema, WorkspaceScopedQuerySchema } from './common.schema';

export const ResourceRecordsQuerySchema = PaginationQuerySchema.extend({
  workspaceId: z.uuid(),
  cloudAccountId: z.uuid().optional(),
  provider: z.enum(CloudProvider).optional(),
  resourceType: z.string().optional(),
  resourceId: z.string().optional(),
  isChanged: z.coerce.boolean().optional(),
  includeDeleted: z.coerce.boolean().optional(),
});
export type ResourceRecordsQuery = z.infer<typeof ResourceRecordsQuerySchema>;

export const ResourceLatestQuerySchema = WorkspaceScopedQuerySchema.extend({
  cloudAccountId: z.uuid().optional(),
  resourceType: z.string().optional(),
  includeDeleted: z.coerce.boolean().optional(),
});
export type ResourceLatestQuery = z.infer<typeof ResourceLatestQuerySchema>;

export const ResourceHistoryQuerySchema = z.object({
  cloudAccountId: z.uuid(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});
export type ResourceHistoryQuery = z.infer<typeof ResourceHistoryQuerySchema>;

export const PushResourceBodySchema = z.object({
  cloudAccountId: z.uuid(),
  workspaceId: z.uuid(),
  provider: z.enum(CloudProvider),
  resources: z
    .array(
      z.object({
        resourceType: z.string().min(1),
        resourceId: z.string().min(1),
        region: z.string().min(1),
        name: z.string().nullable().optional(),
        status: z.string().min(1),
        tags: z.record(z.string(), z.string()).optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
        firstSeenAt: z.coerce.date(),
        lastSeenAt: z.coerce.date(),
      }),
    )
    .min(1)
    .max(1000),
});
export type PushResourceBody = z.infer<typeof PushResourceBodySchema>;

export const MarkDeletedBodySchema = z.object({
  cloudAccountId: z.uuid(),
  resourceIds: z.array(z.string().min(1)).min(1).max(500),
});
export type MarkDeletedBody = z.infer<typeof MarkDeletedBodySchema>;
