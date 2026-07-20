import { z } from 'zod';

export const PaginationQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).default(20),
  offset: z.coerce.number().int().nonnegative().default(0),
});
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

export const WorkspaceScopedQuerySchema = PaginationQuerySchema.extend({
  workspaceId: z.string().uuid(),
});

export const IdParamSchema = z.object({
  id: z.uuid(),
});
export type IdParam = z.infer<typeof IdParamSchema>;

export const ResourceIdParamSchema = z.object({
  id: z.string().min(1),
});
export type ResourceIdParam = z.infer<typeof ResourceIdParamSchema>;


