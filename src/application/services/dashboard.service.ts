/**
 * @file dashboard.service.ts
 * @description Composes a DashboardSummaryDto from cost, resource, and budget
 * repositories. Not in the original route table — drop if out of scope.
 */

import { DashboardSummaryDto, ResourceQueryScope } from '@discover-cloud/shared';
import { DashboardSummaryQuery } from '@api/schemas';
import { IUnitOfWork } from '@domain/unit-of-work';

/**
 * Application service synthesizing data across multiple operational domains
 * (cost, resources, budgets) into unified, high-level dashboard summaries.
 */
export class DashboardService {
  constructor(
    private readonly uow: IUnitOfWork,
  ) {}

  /**
   * Aggregates key metrics for a workspace or specific cloud account, producing
   * the payload required to populate the primary user interface dashboard.
   *
   * @param workspaceId - The unique identifier of the target workspace.
   * @param cloudAccountId - Optional. The specific cloud account to restrict the summary to.
   * @returns A comprehensively mapped summary object containing totals, trends, and top cost drivers.
   */
  public async getSummary(scope: ResourceQueryScope, query: DashboardSummaryQuery): Promise<DashboardSummaryDto> {
    const { cloudAccountId } = query;
    // Prefer the explicit cloudAccountId if provided, otherwise default to all in the scope
    const cloudAccountIds = cloudAccountId ? [cloudAccountId] : scope.cloudAccountIds;
    
    const filters = { cloudAccountIds };

    const [summary, timeSeries, resources, budgets] = await Promise.all([
      this.uow.repositories.costRecords.getSummary(filters),
      this.uow.repositories.costRecords.getTimeSeries(filters, 'day'),
      this.uow.repositories.resourceRecords.findLatest(filters),
      this.uow.repositories.budgetSnapshots.findLatest(filters),
    ]);

    const topServices = Object.entries(summary.byService)
      .map(([label, amount]) => ({ label, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    return {
      totalSpend: summary.totalAmount,
      currency: summary.currency,
      resourceCount: resources.length,
      budgetCount: budgets.length,
      overBudgetCount: budgets.filter((b) => b.actualSpend > b.limitAmount).length,
      topServices,
      costTrend: timeSeries.map((t) => ({
        date: t.period.toISOString().slice(0, 10),
        amount: t.amount,
      })),
    };
  }
}
