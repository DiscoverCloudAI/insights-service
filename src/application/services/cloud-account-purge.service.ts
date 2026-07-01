/**
 * @file cloud-account-purge.service.ts
 * @description Application service coordinating the hard-deletion cascades triggered
 * when a cloud account is detached from a workspace.
 */

import { ILogger, noopLogger } from '@discover-cloud/shared';
import { IUnitOfWork } from '@domain/unit-of-work';
import { mqClient } from '@infrastructure/rabbitmq/rabbitmq.client';

/**
 * Application service managing the exhaustive data scrub and cascade deletion
 * necessary when a cloud account integration is severed from the platform.
 */
export class CloudAccountPurgeService {
  constructor(
    private readonly uow: IUnitOfWork,
    private readonly logger: ILogger = noopLogger,
  ) {}

  /**
   * Executes a synchronized, transactional purge of all analytical, operational,
   * and financial data associated with a specific cloud account. Orphaned binary
   * files are identified and dispatched to asynchronous storage cleanup workers.
   *
   * @param cloudAccountId - The unique identifier of the target cloud account.
   * @param workspaceId - The identifier of the workspace formerly containing the account.
   */
  public async purgeByCloudAccount(cloudAccountId: string, workspaceId: string): Promise<void> {
    const { counts, orphanedReportUrls } = await this.uow.transaction(async () => {
      const reportsToDelete = await this.uow.repositories.reports.findMany(
        { workspaceId, cloudAccountId },
        1000,
        0,
      );

      const orphanedReportUrls = reportsToDelete
        .map((r) => r.storageUrl)
        .filter((url): url is string => !!url);

      const [
        costRecords,
        resourceRecords,
        resourceEvents,
        budgetSnapshots,
        recommendations,
        alerts,
        reports,
        ingestionSnapshots,
      ] = await Promise.all([
        this.uow.repositories.costRecords.deleteByCloudAccount(cloudAccountId),
        this.uow.repositories.resourceRecords.deleteByCloudAccount(cloudAccountId),
        this.uow.repositories.resourceEvents.deleteByCloudAccount(cloudAccountId),
        this.uow.repositories.budgetSnapshots.deleteByCloudAccount(cloudAccountId),
        this.uow.repositories.recommendations.deleteByCloudAccount(cloudAccountId),
        this.uow.repositories.alerts.deleteByCloudAccount(cloudAccountId),
        this.uow.repositories.reports.deleteByCloudAccount(cloudAccountId),
        this.uow.repositories.ingestionSnapshots.deleteByCloudAccount(cloudAccountId),
      ]);

      return {
        counts: {
          costRecords,
          resourceRecords,
          resourceEvents,
          budgetSnapshots,
          recommendations,
          alerts,
          reports,
          ingestionSnapshots,
        },
        orphanedReportUrls,
      };
    });

    this.logger.info({ cloudAccountId, ...counts }, 'Purged insights data for cloud account');

    if (orphanedReportUrls.length > 0) {
      await mqClient.publishEvent('insights-service.report-files-orphaned', {
        source: 'insights-service',
        actor: { type: 'SERVICE', id: 'insights-service' },
        data: { cloudAccountId, storageUrls: orphanedReportUrls },
        occurredAt: new Date().toISOString(),
      });
    }
  }
}
