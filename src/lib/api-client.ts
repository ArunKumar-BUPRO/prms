import type { ApiEnvelope, PaginationMeta } from "@/types/frontend";

export class ApiClientError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

export async function apiRequest<T>(
  input: string,
  init?: RequestInit
): Promise<{ data: T; meta?: PaginationMeta }> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(input, {
    ...init,
    headers,
    cache: "no-store",
  });

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new ApiClientError(
      `Request failed with status ${response.status}.`,
      response.status
    );
  }

  if (!response.ok || !payload.success) {
    throw new ApiClientError(
      payload.error ?? `Request failed with status ${response.status}.`,
      response.status
    );
  }

  return {
    data: payload.data as T,
    meta: payload.meta,
  };
}
