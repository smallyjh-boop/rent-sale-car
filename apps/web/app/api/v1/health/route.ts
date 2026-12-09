import { sb } from '@/lib/server/supabase';

/**
 * 健康检查端点
 * GET /api/v1/health
 *
 * 返回服务状态、数据库连通性、支付模式
 * 供负载均衡器 / 监控系统探测
 */
export async function GET() {
  const started = Date.now();

  let dbStatus: 'ok' | 'error' = 'ok';
  let dbLatencyMs = 0;
  let dbError: string | null = null;

  try {
    const dbStart = Date.now();
    const { error } = await sb().from('users').select('id').limit(1);
    dbLatencyMs = Date.now() - dbStart;
    if (error) {
      dbStatus = 'error';
      dbError = error.message;
    }
  } catch (e) {
    dbStatus = 'error';
    dbError = e instanceof Error ? e.message : 'unknown';
  }

  const paymentMode = process.env.OMISE_SECRET_KEY ? 'omise' : 'mock';
  const slipMode = process.env.SLIP_API_KEY ? 'api' : 'manual';

  const healthy = dbStatus === 'ok';
  const body = {
    success: healthy,
    data: {
      status: healthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      responseTimeMs: Date.now() - started,
      checks: {
        database: { status: dbStatus, latencyMs: dbLatencyMs, error: dbError },
        payment: { mode: paymentMode },
        slipVerification: { mode: slipMode },
      },
      version: process.env.npm_package_version ?? '0.1.0',
      environment: process.env.NODE_ENV ?? 'development',
    },
  };

  return Response.json(body, {
    status: healthy ? 200 : 503,
    headers: { 'Cache-Control': 'no-store' },
  });
}
