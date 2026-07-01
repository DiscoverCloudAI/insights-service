/**
 * @file alert.model.ts
 * @description Domain models for alerts and notifications.
 */

import { AlertStatus, CloudProvider, Severity } from '@discover-cloud/shared';

/**
 * Core entity representing a triggered alert indicating a system, security, or cost event.
 */
export interface Alert {
  id: string;
  workspaceId: string;
  cloudAccountId: string | null;
  provider: CloudProvider | null;
  alertRuleId: string | null;
  resourceId: string | null;
  resourceType: string | null;
  severity: Severity;
  status: AlertStatus;
  title: string;
  message: string;
  metadata: Record<string, unknown>;
  acknowledgedAt: Date | null;
  acknowledgedBy: string | null;
  resolvedAt: Date | null;
  resolvedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Payload to raise a new alert.
 */
export interface CreateAlertInput {
  workspaceId: string;
  cloudAccountId?: string;
  provider?: CloudProvider;
  alertRuleId?: string;
  resourceId?: string;
  resourceType?: string;
  severity: Severity;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}

/**
 * Payload to update the lifecycle state of an alert.
 */
export interface UpdateAlertInput {
  status?: AlertStatus;
  acknowledgedAt?: Date;
  acknowledgedBy?: string;
  resolvedAt?: Date;
  resolvedBy?: string;
}

/**
 * Filters for retrieving specific alerts.
 */
export interface AlertFilters {
  workspaceId: string;
  cloudAccountId?: string;
  alertRuleId?: string;
  severity?: Severity;
  status?: AlertStatus;
  resourceId?: string;
}
