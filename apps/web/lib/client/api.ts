'use client';
import { getBrowserClient } from '@repo/database';
import type { ApiResponse } from '@repo/shared';

/** 客户端请求：自动带上 Supabase session token */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const client = getBrowserClient();
  const { data: { session } } = await client.auth.getSession();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string>),
  };
  if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;

  const res = await fetch(`/api/v1${path}`, { ...init, headers });
  const json = (await res.json()) as ApiResponse<T>;
  if (json.success === false) throw new Error(json.error.message);
  return json.data;
}
