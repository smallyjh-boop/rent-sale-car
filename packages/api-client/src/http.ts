import type { ApiResponse } from '@repo/shared';

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  baseUrl?: string;
}

const defaultBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api/v1';

export class ApiClientError extends Error {
  constructor(public code: string, message: string, public details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, baseUrl = defaultBase, headers, ...rest } = options;

  const res = await fetch(`${baseUrl}${path}`, {
    ...rest,
    headers: { 'Content-Type': 'application/json', ...(headers as Record<string, string>) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let json: ApiResponse<T> | null = null;
  try {
    json = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError('INVALID_RESPONSE', `HTTP ${res.status}`);
  }

  if (!json || json.success === false) {
    const err = json && json.success === false ? json.error : null;
    throw new ApiClientError(err?.code ?? 'UNKNOWN', err?.message ?? 'Request failed', err?.details);
  }
  return json.data;
}
