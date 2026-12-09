-- ============================================================
-- 定时任务配置（Supabase pg_cron）
-- 在执行完所有迁移后运行此文件
-- ============================================================

-- 启用 pg_cron 扩展（Supabase 已预装）
create extension if not exists pg_cron;

-- 1. 每 5 分钟释放超时未支付的库存锁
select cron.schedule(
  'release-expired-locks',
  '*/5 * * * *',
  $$select release_expired_locks()$$
);

-- 2. 每天凌晨 1 点标记逾期账单
select cron.schedule(
  'mark-overdue-bills',
  '0 1 * * *',
  $$select mark_overdue_bills()$$
);

-- 3. 每天凌晨 2 点检查所有商户余额并自动停单
select cron.schedule(
  'check-merchant-credits',
  '0 2 * * *',
  $$
  select check_and_suspend_merchant(id)
  from merchant_credits
  $$
);

-- 4. 每月 1 日凌晨 3 点生成上月账单（需先在代码层实现，或手动触发）
-- 注：账单生成涉及业务逻辑，建议由应用层定时任务调用 /api/v1/admin/bills/generate
-- select cron.schedule(
--   'generate-monthly-bills',
--   '0 3 1 * *',
--   $$select 1$$
-- );

-- 查看已配置的任务
-- select * from cron.job;
