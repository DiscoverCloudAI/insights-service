/**
 * @file dashboard.service.ts
 * @description Composes a DashboardSummaryDto from cost, resource, and budget
 * repositories. Not in the original route table — drop if out of scope.
 */

import { DashboardSummaryDto } from '@discover-cloud/shared';
import { DashboardSummaryQuery } from '@api/schemas';
import { IUnitOfWork } from '@domain/unit-of-work';

/**
 * Application service synthesizing data across multiple operational domains
 * (cost, resources, budgets) into unified, high-level dashboard summaries.
 */
export class DashboardService {
  constructor(private readonly uow: IUnitOfWork) {}

  /**
   * Aggregates key metrics for a workspace or specific cloud account, producing
   * the payload required to populate the primary user interface dashboard.
   *
   * @param workspaceId - The unique identifier of the target workspace.
   * @param cloudAccountId - Optional. The specific cloud account to restrict the summary to.
   * @returns A comprehensively mapped summary object containing totals, trends, and top cost drivers.
   */
  public async getSummary(query: DashboardSummaryQuery): Promise<DashboardSummaryDto> {
    const { workspaceId, cloudAccountId } = query;
    const costFilters = { workspaceId, cloudAccountId };

    const [summary, timeSeries, resources, budgets] = await Promise.all([
      this.uow.repositories.costRecords.getSummary(costFilters),
      this.uow.repositories.costRecords.getTimeSeries(costFilters, 'day'),
      this.uow.repositories.resourceRecords.findLatest({
        workspaceId,
        cloudAccountId,
      }),
      this.uow.repositories.budgetSnapshots.findLatest({
        workspaceId,
        cloudAccountId,
      }),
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
