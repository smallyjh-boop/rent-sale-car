import { NextResponse } from 'next/server';
import type { ApiResponse, ApiError } from '@repo/shared';

export function ok<T>(data: T, pagination?: { page: number; limit: number; total: number }) {
  const body: ApiResponse<T> = pagination
    ? { success: true, data, pagination }
    : { success: true, data };
  return NextResponse.json(body);
}

export function fail(
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  const body: ApiError = {
    success: false,
    error: {
      code,
      message,
      message_en: message,
      message_th: message,
      message_zh: message,
      details,
    },
  };
  return NextResponse.json(body, { status });
}

export function errUnhandled(e: unknown) {
  const msg = e instanceof Error ? e.message : 'Internal error';
  return fail(500, 'INTERNAL', msg);
}
