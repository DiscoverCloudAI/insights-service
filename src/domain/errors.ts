export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NotFoundError extends DomainError {}

export class ConflictError extends DomainError {}

export class ValidationError extends DomainError {}

export function translatePrismaError(err: unknown, entityName: string): Error {
  const code = (err as { code?: string } | null)?.code;

  if (code === 'P2025') {
    return new NotFoundError(`${entityName} not found`);
  }

  if (code === 'P2002') {
    return new ConflictError(`${entityName} violates a unique constraint`);
  }

  if (code === 'P2003') {
    return new ConflictError(
      `${entityName} cannot be deleted/modified because other records still reference it`,
    );
  }

  return err instanceof Error ? err : new Error(String(err));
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
