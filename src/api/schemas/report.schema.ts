import { z } from 'zod';
import { ReportFormat, ReportStatus, ReportType } from '@discover-cloud/shared';
import { PaginationQuerySchema } from './common.schema';

export const ReportsQuerySchema = PaginationQuerySchema.extend({
  workspaceId: z.uuid(),
  cloudAccountId: z.uuid().optional(),
  type: z.enum(ReportType).optional(),
  status: z.enum(ReportStatus).optional(),
  format: z.enum(ReportFormat).optional(),
});
export type ReportsQuery = z.infer<typeof ReportsQuerySchema>;

export const CreateReportBodySchema = z.object({
  workspaceId: z.uuid(),
  cloudAccountId: z.uuid().optional(),
  name: z.string().trim().min(2).max(120),
  type: z.enum(ReportType),
  format: z.enum(ReportFormat),
  filters: z.record(z.string(), z.unknown()).optional(),
  expiresAt: z.coerce.date().optional(),
});
export type CreateReportBody = z.infer<typeof CreateReportBodySchema>;

export const UpdateReportBodySchema = z
  .object({
    status: z.enum(ReportStatus).optional(),
    storageUrl: z.url().optional(),
    fileSizeBytes: z.coerce.bigint().optional(),
    mimeType: z.string().optional(),
    errorMessage: z.string().optional(),
    generatedAt: z.coerce.date().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  });
export type UpdateReportBody = z.infer<typeof UpdateReportBodySchema>;
