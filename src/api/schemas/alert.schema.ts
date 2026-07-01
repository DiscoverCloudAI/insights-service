import { z } from 'zod';
import { AlertStatus, CloudProvider, Severity } from '@discover-cloud/shared';
import { PaginationQuerySchema } from './common.schema';

export const AlertsQuerySchema = PaginationQuerySchema.extend({
  workspaceId: z.uuid(),
  cloudAccountId: z.uuid().optional(),
  alertRuleId: z.uuid().optional(),
  severity: z.enum(Severity).optional(),
  status: z.enum(AlertStatus).optional(),
  resourceId: z.string().optional(),
});
export type AlertsQuery = z.infer<typeof AlertsQuerySchema>;

export const UpdateAlertBodySchema = z
  .object({
    status: z.enum(AlertStatus),
  })
  .refine(
    (data) => data.status === AlertStatus.ACKNOWLEDGED || data.status === AlertStatus.RESOLVED,
    { message: 'status must be ACKNOWLEDGED or RESOLVED' },
  );
export type UpdateAlertBody = z.infer<typeof UpdateAlertBodySchema>;

export const CreateAlertBodySchema = z.object({
  workspaceId: z.uuid(),
  cloudAccountId: z.uuid().optional(),
  provider: z.enum(CloudProvider).optional(), // Will fix nativeEnum in next step
  alertRuleId: z.uuid().optional(),
  resourceId: z.string().optional(),
  resourceType: z.string().optional(),
  severity: z.enum(Severity),
  title: z.string().min(1),
  message: z.string().min(1),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
export type CreateAlertBody = z.infer<typeof CreateAlertBodySchema>;

export const ResolveByAccountBodySchema = z.object({
  cloudAccountId: z.uuid(),
  resolvedBy: z.string().min(1),
});
export type ResolveByAccountBody = z.infer<typeof ResolveByAccountBodySchema>;
