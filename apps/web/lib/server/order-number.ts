import { sb } from './supabase';

/** 生成订单号 THA-YYYYMMDD-XXXXXX */
export async function generateOrderNumber(): Promise<string> {
  const { data } = await sb().rpc('generate_order_number');
  return data ?? 'THA-' + Date.now().toString(36).toUpperCase();
}
