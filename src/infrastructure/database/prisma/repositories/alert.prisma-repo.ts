/**
 * @file alert.prisma-repo.ts
 * @description Prisma implementation of the AlertRepository.
 */

import { AlertStatus } from '@discover-cloud/shared';
import { Alert, AlertFilters, CreateAlertInput, UpdateAlertInput } from '@domain/models';
import { IAlertRepository } from '@domain/repositories';
import { Prisma } from '@prisma/client';
import prisma, { PrismaDbClient } from '../prisma-client';
import { withTranslatedPrismaError } from '../prisma-error-utils';
import { mapAlert } from '../prisma.mappers';

/**
 * Prisma database repository implementation for System Alerts.
 * Manages the lifecycle of actionable insights and security warnings generated
 * by the system and bound to specific cloud resources.
 */
export class AlertPrismaRepository implements IAlertRepository {
  constructor(private readonly db: PrismaDbClient = prisma) {}

  // ─── Write Operations ────────────────────────────────────────────────────────

  /**
   * Records a newly triggered alert directly into the database.
   *
   * @param input - The payload defining the source resource, severity, and message.
   * @returns The fully instantiated Alert domain entity.
   */
  public create = async (input: CreateAlertInput): Promise<Alert> => {
    const record = await withTranslatedPrismaError('Alert', async () => {
      return this.db.alert.create({
        data: {
          workspaceId: input.workspaceId,
          cloudAccountId: input.cloudAccountId,
          provider: input.provider,
          alertRuleId: input.alertRuleId,
          resourceId: input.resourceId,
          resourceType: input.resourceType,
          severity: input.severity,
          title: input.title,
          message: input.message,
          metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
        },
      });
    });

    return mapAlert(record);
  };

  /**
   * Modifies the mutable lifecycle states of an existing alert, specifically
   * targeting acknowledgment and resolution updates.
   *
   * @param id - The unique internal identifier of the alert.
   * @param input - The subset of fields to update.
   * @returns The updated Alert domain entity.
   */
  public update = async (id: string, input: UpdateAlertInput): Promise<Alert> => {
    const record = await withTranslatedPrismaError('Alert', async () => {
      return this.db.alert.update({
        where: { id },
        data: {
          ...(input.status && { status: input.status }),
          ...(input.acknowledgedAt && { acknowledgedAt: input.acknowledgedAt }),
          ...(input.acknowledgedBy && { acknowledgedBy: input.acknowledgedBy }),
          ...(input.resolvedAt && { resolvedAt: input.resolvedAt }),
          ...(input.resolvedBy && { resolvedBy: input.resolvedBy }),
        },
      });
    });

    return mapAlert(record);
  };

  /**
   * Bulk marks all open or acknowledged alerts associated with a specific cloud
   * account as resolved.
   *
   * @param cloudAccountId - The cloud account ID.
   * @param resolvedBy - The identity enacting the bulk resolution.
   * @returns The total number of alerts modified.
   */
  public resolveByCloudAccount = async (
    cloudAccountId: string,
    resolvedBy: string,
  ): Promise<number> => {
    const result = await withTranslatedPrismaError('Alert', async () => {
      return this.db.alert.updateMany({
        where: {
          cloudAccountId,
          status: { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] },
        },
        data: {
          status: AlertStatus.RESOLVED,
          resolvedAt: new Date(),
          resolvedBy,
        },
      });
    });

    return result.count;
  };

  /**
   * Irreversibly purges all alerts bound to a specific cloud account.
   * Typically executed when the parent cloud account is hard-deleted.
   *
   * @param cloudAccountId - The targeted cloud account ID.
   * @returns The total number of alerts deleted.
   */
  public deleteByCloudAccount = async (cloudAccountId: string): Promise<number> => {
    const result = await withTranslatedPrismaError('Alert', async () => {
      return this.db.alert.deleteMany({ where: { cloudAccountId } });
    });

    return result.count;
  };

  // ─── Read Operations ─────────────────────────────────────────────────────────

  /**
   * Retrieves an alert strictly by its internal database ID.
   *
   * @param id - The unique internal identifier.
   * @returns The resolved Alert entity, or null if undiscovered.
   */
  public findById = async (id: string): Promise<Alert | null> => {
    const record = await this.db.alert.findUnique({ where: { id } });

    if (record) {
      return mapAlert(record);
    }

    return null;
  };

  /**
   * Executes a paginated query returning alerts matching a complex filter schema.
   *
   * @param filters - The dynamic parameters used to restrict the result set.
   * @param limit - Maximum numerical boundary for records returned.
   * @param offset - Pagination cursor denoting where to begin extraction.
   * @returns A sorted array containing matching Alert entities.
   */
  public findMany = async (filters: AlertFilters, limit = 100, offset = 0): Promise<Alert[]> => {
    const records = await this.db.alert.findMany({
      where: this.buildWhere(filters),
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });

    return records.map((record) => {
      return mapAlert(record);
    });
  };

  /**
   * Calculates the total volume of alerts matching specific filters.
   *
   * @param filters - The dynamic parameters used to calculate the subset.
   * @returns The absolute count of matching alerts.
   */
  public count = async (filters: AlertFilters): Promise<number> => {
    return this.db.alert.count({ where: this.buildWhere(filters) });
  };

  // ─── Private Helpers ─────────────────────────────────────────────────────────

  /**
   * Constructs the deep Prisma `where` clause used extensively in read operations.
   *
   * @param filters - The domain-level filter schema.
   * @returns The constructed Prisma query object.
   */
  private buildWhere = (filters: AlertFilters): Prisma.AlertWhereInput => {
    return {
      workspaceId: filters.workspaceId,
      ...(filters.cloudAccountId && { cloudAccountId: filters.cloudAccountId }),
      ...(filters.alertRuleId && { alertRuleId: filters.alertRuleId }),
      ...(filters.severity && { severity: filters.severity }),
      ...(filters.status && { status: filters.status }),
      ...(filters.resourceId && { resourceId: filters.resourceId }),
    };
  };
}
