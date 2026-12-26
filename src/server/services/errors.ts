import { Prisma } from "@/generated/prisma/client";

export class ServiceError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number = 400) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
  }
}

export function isPrismaUniqueError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export function isPrismaNotFoundError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  );
}

export function isPrismaForeignKeyError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2003"
  );
}

export function mapPrismaError(error: unknown): ServiceError | null {
  if (error instanceof ServiceError) {
    return error;
  }
  if (isPrismaUniqueError(error)) {
    return new ServiceError(
      "A record with this unique value already exists.",
      409
    );
  }
  if (isPrismaNotFoundError(error)) {
    return new ServiceError("Requested record was not found.", 404);
  }
  if (isPrismaForeignKeyError(error)) {
    return new ServiceError(
      "Operation conflicts with related records or references an invalid ID.",
      409
    );
  }
  return null;
}
