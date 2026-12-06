-- ============================================================
-- 003_booking_functions.sql
-- 核心业务函数：库存锁定 / 订单号生成 / 佣金计算
-- ============================================================

-- 生成订单号 THA-YYYYMMDD-XXXXXX
create or replace function generate_order_number() returns text as $$
declare
  seq text;
begin
  seq := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
  return 'THA-' || to_char(now() at time zone 'Asia/Bangkok', 'YYYYMMDD') || '-' || seq;
end;
$$ language plpgsql;

-- 计算订单租期天数（含跨月价格策略）
create or replace function calc_rental_price(
  p_daily numeric,
  p_weekly numeric,
  p_monthly numeric,
  p_days integer
) returns numeric as $$
declare
  v_months integer;
  v_remainder integer;
  v_total numeric := 0;
begin
  if p_days <= 0 then return 0; end if;

  -- 满30天按月租
  v_months := p_days / 30;
  v_remainder := p_days % 30;

  if v_months > 0 and p_monthly is not null then
    v_total := v_total + v_months * p_monthly;
  else
    v_months := 0;
    v_remainder := p_days;
  end if;

  -- 剩余天数：满7天按周租
  if v_remainder >= 7 and p_weekly is not null then
    v_total := v_total + (v_remainder / 7) * p_weekly;
    v_remainder := v_remainder % 7;
  end if;

  v_total := v_total + v_remainder * p_daily;
  return round(v_total, 2);
end;
$$ language plpgsql immutable;

-- 锁库存（事务内调用，失败抛异常）
create or replace function lock_vehicle_dates(
  p_vehicle_id uuid,
  p_order_id uuid,
  p_pickup date,
  p_return date,
  p_lock_minutes integer default 15
) returns void as $$
declare
  v_missing integer;
  v_days integer;
begin
  -- 检查日期区间内每一天是否都存在可用记录
  select count(*) into v_missing
  from generate_series(p_pickup, p_return - 1, '1 day') d
  where not exists (
    select 1 from vehicle_availability va
    where va.vehicle_id = p_vehicle_id
      and va.date = d::date
      and va.is_available = true
  );

  if v_missing > 0 then
    raise exception 'VEHICLE_UNAVAILABLE' using errcode = 'P0001';
  end if;

  -- 锁定
  update vehicle_availability
  set is_available = false,
      locked_by_order = p_order_id,
      locked_until = now() + (p_lock_minutes || ' minutes')::interval
  where vehicle_id = p_vehicle_id
    and date >= p_pickup
    and date < p_return;

  get diagnostics v_days = row_count;
  if v_days = 0 then
    raise exception 'VEHICLE_UNAVAILABLE' using errcode = 'P0001';
  end if;
end;
$$ language plpgsql;

-- 释放过期锁（定时任务调用）
create or replace function release_expired_locks() returns integer as $$
declare
  v_count integer := 0;
begin
  with expired as (
    update vehicle_availability
    set is_available = true,
        locked_by_order = null,
        locked_until = null
    where locked_until is not null
      and locked_until < now()
      and is_available = false
    returning locked_by_order
  )
  select count(*) into v_count from expired;

  -- 把超时未支付的订单标记为取消
  update orders
  set status = 'cancelled',
      cancelled_reason = 'payment_timeout'
  where status = 'pending_payment'
    and created_at < now() - interval '20 minutes';

  return v_count;
end;
$$ language plpgsql;
