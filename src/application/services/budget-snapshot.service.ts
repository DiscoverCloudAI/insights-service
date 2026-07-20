/**
 * @file budget-snapshot.service.ts
 * @description Application service for budget ingestion and breach queries.
 */

import {
  PushBudgetBody as BudgetInput,
  BudgetLatestQuery,
  BudgetBreachedQuery,
} from '@api/schemas';
import { CountResponseDto, BudgetRecordDto, ResourceQueryScope } from '@discover-cloud/shared';
import {
  BudgetSnapshotFilters,
  CreateBudgetSnapshotInput,
} from '@domain/models/budget-snapshot.model';
import { IUnitOfWork } from '@domain/unit-of-work';
import { toBudgetRecordDto } from '../mappers/dto.mappers';

/**
 * Application service managing the ingestion, normalization, and evaluation
 * of cloud budget data against actual and forecasted expenditure metrics.
 */
export class BudgetSnapshotService {
  constructor(
    private readonly uow: IUnitOfWork,
  ) {}

  /**
   * Bulk persists a collection of synchronized budget metrics mapped to a specific cloud account.
   *
   * @param payload - The standardized payload containing the cloud environment context and an array of budget records.
   * @returns An object indicating the total count of snapshot records successfully persisted.
   */
  public async pushBudgets(payload: BudgetInput): Promise<CountResponseDto> {
    const inputs: CreateBudgetSnapshotInput[] = payload.budgets.map((b) => ({
      workspaceId: payload.workspaceId,
      cloudAccountId: payload.cloudAccountId,
      provider: payload.provider,
      name: b.name,
      limitAmount: b.limitAmount,
      actualSpend: b.actualSpend,
      forecastSpend: b.forecastSpend,
      currency: b.currency,
      period: b.period,
    }));

    const count = await this.uow.transaction(async () => {
      return this.uow.repositories.budgetSnapshots.bulkCreate(inputs);
    });

    return { count };
  }

  /**
   * Retrieves the most recent iteration of budget configurations and their corresponding
   * current spend snapshots, optionally filtered by specific constraints.
   *
   * @param filters - Constraints defining which budget snapshots to retrieve (e.g., workspace, provider).
   * @returns An array of the mapped budget record data objects.
   */
  public async findLatest(query: BudgetLatestQuery): Promise<BudgetRecordDto[]> {
    const filters: BudgetSnapshotFilters = query;
    const rows = await this.uow.repositories.budgetSnapshots.findLatest(filters);

    return rows.map(toBudgetRecordDto);
  }

  /**
   * Scans a workspace to identify all active budgets where the current actual expenditure
   * has exceeded the defined limit thresholds.
   *
   * @param workspaceId - The unique identifier of the target workspace.
   * @returns An array of mapped budget record objects indicating a state of breach.
   */
  public async findBreached(scope: ResourceQueryScope, query: BudgetBreachedQuery): Promise<BudgetRecordDto[]> {
    const rows = await this.uow.repositories.budgetSnapshots.findBreached(scope.cloudAccountIds);

    return rows.map(toBudgetRecordDto);
  }
}
