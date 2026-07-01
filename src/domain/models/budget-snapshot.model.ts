/**
 * @file budget-snapshot.model.ts
 * @description Domain models for budget snapshots.
 */

import { BudgetPeriod, BudgetStatus, CloudProvider } from '@discover-cloud/shared';

/**
 * Core entity representing a frozen state of budget evaluation at a given time.
 */
export interface BudgetSnapshot {
  id: string;
  workspaceId: string;
  cloudAccountId: string;
  provider: CloudProvider;
  name: string;
  limitAmount: number;
  actualSpend: number;
  forecastSpend: number;
  currency: string;
  period: BudgetPeriod;
  status: BudgetStatus;
  recordedAt: Date;
}

/**
 * Payload to record a new budget snapshot.
 */
export interface CreateBudgetSnapshotInput {
  workspaceId: string;
  cloudAccountId: string;
  provider: CloudProvider;
  name: string;
  limitAmount: number;
  actualSpend: number;
  forecastSpend: number;
  currency?: string;
  period: BudgetPeriod;
  status?: BudgetStatus;
}

/**
 * Filter criteria for querying historical budget snapshots.
 */
export interface BudgetSnapshotFilters {
  workspaceId: string;
  cloudAccountId?: string;
  provider?: CloudProvider;
  status?: BudgetStatus;
  period?: BudgetPeriod;
}
