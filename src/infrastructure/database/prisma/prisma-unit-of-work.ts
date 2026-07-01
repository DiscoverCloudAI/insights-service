/**
 * @file prisma-unit-of-work.ts
 * @description Unit of Work pattern implementation for managing database transactions in the Insights Service.
 */

import { IRepositoryContext, IUnitOfWork, TransactionOptions } from '@domain/unit-of-work';
import { Prisma, PrismaClient } from '@prisma/client';
import { AsyncLocalStorage } from 'async_hooks';
import { PrismaDbClient } from './prisma-client';
import {
  AlertPrismaRepository,
  BudgetSnapshotPrismaRepository,
  CostRecordPrismaRepository,
  ExchangeRatePrismaRepository,
  IngestionSnapshotPrismaRepository,
  RecommendationPrismaRepository,
  ReportPrismaRepository,
  ResourceEventPrismaRepository,
  ResourceRecordPrismaRepository,
} from './repositories';

const IS_DEV_OR_TEST = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';

/**
 * Whitelist of read-only method prefixes. Anything not matching is treated
 * as a write and blocked outside an active transaction.
 */
const READ_METHOD_PATTERN = /^(find|get|list|count|exists|search|resolve|check|is|has)/i;

function wrapWithWriteGuard<T extends object>(repo: T, repoName: string): T {
  return new Proxy(repo, {
    get(target, prop, receiver) {
      if (typeof prop === 'symbol') {
        return Reflect.get(target, prop, receiver);
      }

      if (prop === 'then') {
        return undefined;
      }

      const value = Reflect.get(target, prop, receiver);

      if (typeof value !== 'function') {
        return value;
      }

      if (READ_METHOD_PATTERN.test(prop)) {
        return value.bind(target);
      }

      return (..._args: unknown[]) => {
        throw new Error(
          `Refusing to call ${repoName}.${prop}() outside an active transaction. ` +
            `Wrap this call in this.uow.transaction(async () => { ... }).`,
        );
      };
    },
  });
}

export class PrismaUnitOfWork implements IUnitOfWork {
  private readonly als = new AsyncLocalStorage<IRepositoryContext>();
  private readonly defaultRepositories: IRepositoryContext;

  constructor(private readonly prisma: PrismaClient) {
    this.defaultRepositories = this.initRepositories(prisma, /* isTransactional */ false);
  }

  get repositories(): IRepositoryContext {
    return this.als.getStore() || this.defaultRepositories;
  }

  private initRepositories(
    tx: PrismaClient | Prisma.TransactionClient,
    isTransactional: boolean,
  ): IRepositoryContext {
    const dbClient = tx as PrismaDbClient;
    const repos: IRepositoryContext = {
      alerts: new AlertPrismaRepository(dbClient),
      budgetSnapshots: new BudgetSnapshotPrismaRepository(dbClient),
      costRecords: new CostRecordPrismaRepository(dbClient),
      exchangeRates: new ExchangeRatePrismaRepository(dbClient),
      ingestionSnapshots: new IngestionSnapshotPrismaRepository(dbClient),
      recommendations: new RecommendationPrismaRepository(dbClient),
      reports: new ReportPrismaRepository(dbClient),
      resourceEvents: new ResourceEventPrismaRepository(dbClient),
      resourceRecords: new ResourceRecordPrismaRepository(dbClient),
    };

    if (IS_DEV_OR_TEST && !isTransactional) {
      for (const key of Object.keys(repos) as Array<keyof IRepositoryContext>) {
        repos[key] = wrapWithWriteGuard(repos[key], key) as never;
      }
    }

    return repos;
  }

  async transaction<T>(work: () => Promise<T>, options?: TransactionOptions): Promise<T> {
    if (this.als.getStore()) {
      return work();
    }

    const prismaOptions: {
      maxWait?: number;
      timeout?: number;
      isolationLevel?: Prisma.TransactionIsolationLevel;
    } = {
      maxWait: 5000,
      timeout: 10000,
    };

    if (options?.isolationLevel) {
      prismaOptions.isolationLevel = options.isolationLevel as Prisma.TransactionIsolationLevel;
    }

    return this.prisma.$transaction(async (tx) => {
      const txRepos = this.initRepositories(tx, /* isTransactional */ true);

      return this.als.run(txRepos, () => work());
    }, prismaOptions);
  }
}
