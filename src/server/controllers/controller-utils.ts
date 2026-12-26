import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import type { Role } from "@/generated/prisma/enums";
import type {
  ApiResponse,
  IAuthenticatedUser,
  IPaginationMeta,
} from "@/server/interfaces/api.interface";
import { mapPrismaError, ServiceError } from "@/server/services/errors";

export function jsonSuccess<T>(
  data: T,
  status: number = 200,
  meta?: IPaginationMeta
): NextResponse<ApiResponse<T>> {
  const payload: ApiResponse<T> = {
    success: true,
    data,
    ...(meta !== undefined ? { meta } : {}),
  };
  return NextResponse.json(payload, { status });
}

export function jsonError(
  error: string,
  status: number = 400
): NextResponse<ApiResponse<never>> {
  return NextResponse.json({ success: false, error }, { status });
}

export function formatZodError(error: ZodError): string {
  return error.issues
    .map((issue) =>
      issue.path.length > 0
        ? `${issue.path.join(".")}: ${issue.message}`
        : issue.message
    )
    .join("; ");
}

export function assertRole(
  actor: IAuthenticatedUser,
  allowedRoles: readonly Role[]
): void {
  if (!allowedRoles.includes(actor.role)) {
    throw new ServiceError(
      "You do not have permission to perform this action.",
      403
    );
  }
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ServiceError("Invalid JSON request body.", 400);
  }
}

export function searchParamsToObject(
  searchParams: URLSearchParams
): Record<string, string> {
  const result: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    const trimmed = value.trim();
    if (trimmed !== "") {
      result[key] = trimmed;
    }
  });
  return result;
}

export function handleControllerError(
  error: unknown
): NextResponse<ApiResponse<never>> {
  const mapped = mapPrismaError(error);
  if (mapped) {
    return jsonError(mapped.message, mapped.statusCode);
  }

  console.error("[API Controller Error]", error);
  return jsonError("An unexpected server error occurred.", 500);
}
