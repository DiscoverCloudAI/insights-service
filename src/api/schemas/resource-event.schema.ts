import { z } from 'zod';
import { CloudProvider, ResourceEventType, Severity } from '@discover-cloud/shared';
import { PaginationQuerySchema } from './common.schema';

export const ResourceEventsQuerySchema = PaginationQuerySchema.extend({
  workspaceId: z.uuid(),
  cloudAccountId: z.uuid().optional(),
  resourceId: z.string().optional(),
  resourceType: z.string().optional(),
  eventType: z.enum(ResourceEventType).optional(),
  severity: z.enum(Severity).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
export type ResourceEventsQuery = z.infer<typeof ResourceEventsQuerySchema>;

export const PushResourceEventsBodySchema = z.object({
  cloudAccountId: z.uuid(),
  workspaceId: z.uuid(),
  provider: z.enum(CloudProvider),
  events: z
    .array(
      z.object({
        resourceId: z.string().min(1),
        resourceType: z.string().min(1),
        eventType: z.enum(ResourceEventType),
        severity: z.enum(Severity).optional(),
        title: z.string().min(1),
        description: z.string().optional(),
        before: z.record(z.string(), z.unknown()).optional(),
        after: z.record(z.string(), z.unknown()).optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
        occurredAt: z.coerce.date(),
      }),
    )
    .min(1)
    .max(1000),
});
export type PushResourceEventsBody = z.infer<typeof PushResourceEventsBodySchema>;
