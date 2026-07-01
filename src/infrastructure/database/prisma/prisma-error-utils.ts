/**
 * @file prisma-error-utils.ts
 * @description Utilities to handle and translate Prisma-specific database errors into generic application errors for Insights Service.
 */

import { ConflictError, InternalServerError, NotFoundError } from '@discover-cloud/shared';

export function translatePrismaError(err: unknown, entityName: string): Error {
  const code = (err as { code?: string } | null)?.code;

  if (code === 'P2025') {
    return new NotFoundError(`${entityName} not found`);
  }

  if (code === 'P2002') {
    return new ConflictError(`${entityName} already exists or violates a unique constraint`);
  }

  if (code === 'P2003') {
    return new ConflictError(`${entityName} violates a required relation constraint`);
  }

  return err instanceof Error ? err : new InternalServerError(String(err));
}

export async function withTranslatedPrismaError<T>(
  entityName: string,
  work: () => Promise<T>,
): Promise<T> {
  try {
    return await work();
  } catch (err) {
    throw translatePrismaError(err, entityName);
  }
}
