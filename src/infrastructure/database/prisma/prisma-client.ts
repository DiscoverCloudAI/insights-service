/**
 * @file prisma-client.ts
 * @description Instantiation and configuration of the Prisma ORM client for the Insights Service.
 */

import { Prisma, PrismaClient } from '@prisma/client';

export type PrismaDbClient = PrismaClient | Prisma.TransactionClient;

const log: Prisma.PrismaClientOptions['log'] =
  process.env.NODE_ENV === 'production' ? ['error'] : ['query', 'warn', 'error'];

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
};

const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
