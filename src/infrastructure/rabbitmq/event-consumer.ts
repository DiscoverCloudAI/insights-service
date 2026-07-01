/**
 * @file event-consumer.ts
 * @description RabbitMQ event consumer for reacting to external events in the Insights Service.
 */

import { logger } from '@api/utils/logger.utils';
import { BudgetSnapshotService } from '@application/services/budget-snapshot.service';
import { CloudAccountPurgeService } from '@application/services/cloud-account-purge.service';
import { CostRecordService } from '@application/services/cost-record.service';
import { IngestionSnapshotService } from '@application/services/ingestion-snapshot.service';
import { ResourceRecordService } from '@application/services/resource-record.service';
import { mqClient } from './rabbitmq.client';
import { CloudProvider } from '@discover-cloud/shared';
import { PushResourceBody, PushCostBody, PushBudgetBody } from '@api/schemas';

export interface CloudFetchCompletedPayload {
  occurredAt?: string;
  data: {
    syncJobId?: string;
    cloudAccountId: string;
    workspaceId: string;
    provider: CloudProvider;
    resources?: PushResourceBody['resources'];
    costs?: PushCostBody['costs'];
    budgets?: PushBudgetBody['budgets'];
  };
}

export interface CloudAccountDeletedPayload {
  data?: {
    cloudAccountId?: string;
    workspaceId?: string;
  };
}

export class EventConsumer {
  constructor(
    private readonly costRecordService: CostRecordService,
    private readonly resourceRecordService: ResourceRecordService,
    private readonly budgetSnapshotService: BudgetSnapshotService,
    private readonly ingestionSnapshotService: IngestionSnapshotService,
    private readonly purgeService: CloudAccountPurgeService,
  ) {}

  async start(): Promise<void> {
    // Listen to Cloud.FetchCompleted
    await mqClient.subscribe(
      'insights-service.cloud-fetch-completed',
      'cloud.fetch.completed',
      async (rawPayload: unknown) => {
        const payload = rawPayload as CloudFetchCompletedPayload;

        logger.info(
          {
            cloudAccountId: payload.data?.cloudAccountId,
            resourceCount: payload.data?.resources?.length ?? 0,
            costCount: payload.data?.costs?.length ?? 0,
            budgetCount: payload.data?.budgets?.length ?? 0,
          },
          'Received cloud.fetch.completed event',
        );

        const { cloudAccountId, workspaceId, provider, resources, costs, budgets } = payload.data;
        const startedAt = Date.now();

        const results = await Promise.allSettled([
          resources?.length
            ? this.resourceRecordService.pushResources({
                cloudAccountId,
                workspaceId,
                provider,
                resources,
              })
            : Promise.resolve({ count: 0 }),
          costs?.length
            ? this.costRecordService.pushCosts({
                cloudAccountId,
                workspaceId,
                provider,
                costs,
              })
            : Promise.resolve({ count: 0 }),
          budgets?.length
            ? this.budgetSnapshotService.pushBudgets({
                cloudAccountId,
                workspaceId,
                provider,
                budgets,
              })
            : Promise.resolve({ count: 0 }),
        ]);

        const [resourceResult, costResult, budgetResult] = results;

        for (const [label, result] of [
          ['resources', resourceResult],
          ['costs', costResult],
          ['budgets', budgetResult],
        ] as const) {
          if (result.status === 'rejected') {
            logger.error(
              { cloudAccountId, workspaceId, reason: result.reason },
              `Failed to ingest ${label} from cloud.fetch.completed`,
            );
          }
        }

        await this.ingestionSnapshotService.create({
          workspaceId,
          cloudAccountId,
          syncJobId: payload.data?.syncJobId ?? `event:${payload.occurredAt}`,
          resourcesFound: resources?.length ?? 0,
          resourcesAdded: resourceResult.status === 'fulfilled' ? resourceResult.value.count : 0,
          costRecordsImported: costResult.status === 'fulfilled' ? costResult.value.count : 0,
          budgetsImported: budgetResult.status === 'fulfilled' ? budgetResult.value.count : 0,
          durationMs: Date.now() - startedAt,
        });

        logger.info({ cloudAccountId, workspaceId }, 'cloud.fetch.completed processed');
      },
    );

    // Listen to Cloud.Account.Deleted — fired on single-account disconnect
    // and as part of cloud-service's org/workspace cascade-delete relay.
    await mqClient.subscribe(
      'insights-service.cloud-account-deleted',
      'cloud.account.deleted',
      async (rawPayload: unknown) => {
        const payload = rawPayload as CloudAccountDeletedPayload;

        logger.info({ payload }, 'Received cloud.account.deleted event');
        if (payload.data?.cloudAccountId && payload.data?.workspaceId) {
          await this.purgeService.purgeByCloudAccount(
            payload.data.cloudAccountId,
            payload.data.workspaceId,
          );
        }
      },
    );
  }
}
