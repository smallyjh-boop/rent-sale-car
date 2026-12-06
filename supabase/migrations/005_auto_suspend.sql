-- ============================================================
-- 005_auto_suspend.sql
-- 余额不足自动停单 + 月度账单结清逻辑
-- ============================================================

-- ------------------------------------------------------------
-- 函数：检查余额并在不足时自动暂停商户
-- ------------------------------------------------------------
create or replace function check_and_suspend_merchant(p_merchant_id uuid)
returns boolean as $$
declare
  v_credits record;
  v_should_suspend boolean;
begin
  select credit_balance, low_balance_threshold, auto_suspended
  into v_credits
  from merchant_credits
  where merchant_id = p_merchant_id;

  if not found then
    return false;
  end if;

  v_should_suspend := v_credits.credit_balance < v_credits.low_balance_threshold;

  -- 同步 auto_suspended 标记
  if v_should_suspend <> v_credits.auto_suspended then
    update merchant_credits
    set auto_suspended = v_should_suspend, updated_at = now()
    where merchant_id = p_merchant_id;
  end if;

  return v_should_suspend;
end;
$$ language plpgsql;

-- ------------------------------------------------------------
-- 函数：商户是否可以接单（综合检查）
-- ------------------------------------------------------------
create or replace function merchant_can_accept_orders(p_merchant_id uuid)
returns table (can_accept boolean, reason text) as $$
declare
  v_status text;
  v_suspended boolean;
  v_overdue integer;
begin
  select status into v_status from merchants where id = p_merchant_id;

  if v_status is null then
    return query select false, '商户不存在';
    return;
  end if;

  if v_status <> 'approved' then
    return query select false, '商户未审核通过';
    return;
  end if;

  select auto_suspended into v_suspended from merchant_credits where merchant_id = p_merchant_id;
  if coalesce(v_suspended, false) then
    return query select false, '预付佣金余额不足，请充值';
    return;
  end if;

  -- 检查是否有逾期账单
  select count(*) into v_overdue
  from merchant_bills
  where merchant_id = p_merchant_id
    and status = 'overdue';

  if v_overdue > 0 then
    return query select false, '存在逾期未缴佣金账单';
    return;
  end if;

  return query select true, 'ok';
end;
$$ language plpgsql stable;

-- ------------------------------------------------------------
-- 函数：标记逾期账单（定时任务调用）
-- ------------------------------------------------------------
create or replace function mark_overdue_bills() returns integer as $$
declare
  v_count integer;
begin
  with overdue as (
    update merchant_bills
    set status = 'overdue'
    where status = 'unpaid'
      and due_date < current_date
    returning id
  )
  select count(*) into v_count from overdue;

  return v_count;
end;
$$ language plpgsql;

-- ------------------------------------------------------------
-- 函数：结清账单（从预付额度扣或标记已付）
-- ------------------------------------------------------------
create or replace function settle_bill(
  p_bill_id uuid,
  p_paid_amount numeric,
  p_channel commission_channel
) returns boolean as $$
declare
  v_bill record;
  v_new_paid numeric;
  v_status text;
begin
  select id, merchant_id, total_commission, paid_amount
  into v_bill
  from merchant_bills where id = p_bill_id;

  if not found then return false; end if;

  v_new_paid := coalesce(v_bill.paid_amount, 0) + p_paid_amount;

  if v_new_paid >= v_bill.total_commission then
    v_status := 'paid';
  else
    v_status := 'partial';
  end if;

  update merchant_bills
  set paid_amount = v_new_paid,
      status = v_status,
      paid_at = case when v_status = 'paid' then now() else paid_at end
  where id = p_bill_id;

  -- 标记对应佣金台账为已收
  if v_status = 'paid' then
    update commission_ledger
    set status = 'collected', channel = p_channel, collected_at = now()
    where merchant_id = v_bill.merchant_id
      and status in ('pending', 'overdue');
  end if;

  return v_status = 'paid';
end;
$$ language plpgsql;

-- ------------------------------------------------------------
-- 触发器：佣金台账变动后检查余额
-- ------------------------------------------------------------
create or replace function trg_after_commission_deduct()
returns trigger as $$
begin
  perform check_and_suspend_merchant(new.merchant_id);
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_commission_check_balance on merchant_credit_transactions;
create trigger trg_commission_check_balance
  after insert on merchant_credit_transactions
  for each row
  when (new.type = 'commission_deduct')
  execute function trg_after_commission_deduct();
