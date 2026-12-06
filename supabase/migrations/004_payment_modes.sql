-- ============================================================
-- 004_payment_modes.sql
-- 多支付方式支持：拆单支付 / 线下支付 / 佣金台账 / 商户信用
-- ============================================================

-- ------------------------------------------------------------
-- 支付方式枚举
-- ------------------------------------------------------------
create type payment_method_type as enum (
  'credit_card',       -- 信用卡（线上，平台收）
  'promptpay',         -- PromptPay QR（线上，平台收）
  'bank_transfer_platform',  -- 银行转账到平台
  'bank_transfer_merchant',  -- 银行转账到商户（线下）
  'cash_merchant'      -- 现金付商户（线下）
);

create type payment_scope as enum ('online', 'offline');
create type offline_payment_status as enum ('pending', 'verified', 'rejected');
create type commission_status as enum ('pending', 'collected', 'waived', 'overdue');
create type commission_channel as enum ('online_deposit', 'monthly_bill', 'credit_balance', 'manual');

-- ------------------------------------------------------------
-- 扩展 orders：拆单字段
-- ------------------------------------------------------------
alter table orders
  add column if not exists online_amount numeric(10,2) not null default 0,
  add column if not exists offline_amount numeric(10,2) not null default 0,
  add column if not exists payment_mode text not null default 'online_full'
    check (payment_mode in ('online_full', 'split', 'offline_full')),
  add column if not exists offline_payment_confirmed boolean not null default false,
  add column if not exists offline_confirmed_at timestamptz;

comment on column orders.online_amount is '线上支付金额（佣金+押金）';
comment on column orders.offline_amount is '线下支付金额（余款付商户）';
comment on column orders.payment_mode is 'online_full=全额线上 / split=拆单 / offline_full=全额线下';

-- ------------------------------------------------------------
-- 支付方式记录（替代原 payments 的单一结构，保留兼容）
-- ------------------------------------------------------------
create table if not exists order_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  scope payment_scope not null,
  method payment_method_type not null,
  amount numeric(10,2) not null check (amount >= 0),
  currency text not null default 'THB',
  status tx_status not null default 'pending',
  -- 线下支付核验
  slip_url text,
  slip_transaction_ref text,
  slip_verified boolean not null default false,
  verified_by uuid references users(id),
  verified_at timestamptz,
  rejection_reason text,
  -- 外部支付网关
  gateway text,
  gateway_charge_id text,
  raw_response jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (order_id, scope, method)
);

comment on table order_payments is '订单支付记录，区分线上（平台收）和线下（商户收）';

-- 线下支付核验队列
create table if not exists offline_payment_verifications (
  id uuid primary key default gen_random_uuid(),
  order_payment_id uuid not null references order_payments(id) on delete cascade,
  order_id uuid not null references orders(id) on delete cascade,
  submitted_by uuid not null references users(id),
  slip_url text not null,
  amount numeric(10,2) not null,
  status offline_payment_status not null default 'pending',
  reviewed_by uuid references users(id),
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 佣金台账（关键：确保服务费必收）
-- ------------------------------------------------------------
create table if not exists commission_ledger (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  order_id uuid not null references orders(id) on delete cascade,
  commission_rate numeric(4,2) not null,
  commission_amount numeric(10,2) not null,
  status commission_status not null default 'pending',
  channel commission_channel,
  collected_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  unique (order_id)
);

create index if not exists idx_commission_merchant_status on commission_ledger(merchant_id, status);
create index if not exists idx_commission_created on commission_ledger(created_at desc);
comment on table commission_ledger is '佣金台账：记录每单应缴佣金及其收取状态，是平台收入的核心账本';

-- ------------------------------------------------------------
-- 商户信用账户（预付佣金额度 + 履约保证金）
-- ------------------------------------------------------------
create table if not exists merchant_credits (
  merchant_id uuid primary key references merchants(id) on delete cascade,
  credit_balance numeric(12,2) not null default 0,
  deposit_held numeric(12,2) not null default 0,
  total_topped_up numeric(12,2) not null default 0,
  low_balance_threshold numeric(10,2) not null default 3000,
  auto_suspended boolean not null default false,
  updated_at timestamptz not null default now()
);

comment on table merchant_credits is '商户信用账户：预付佣金余额 + 履约保证金，余额不足自动暂停接单';

-- 信用变动流水
create table if not exists merchant_credit_transactions (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  type text not null check (type in ('topup', 'commission_deduct', 'deposit_add', 'deposit_refund', 'adjustment')),
  amount numeric(12,2) not null,
  balance_after numeric(12,2) not null,
  order_id uuid references orders(id),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_credit_tx_merchant on merchant_credit_transactions(merchant_id, created_at desc);

-- ------------------------------------------------------------
-- 商户月度账单
-- ------------------------------------------------------------
create table if not exists merchant_bills (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  bill_month text not null,  -- YYYY-MM
  order_count integer not null default 0,
  total_commission numeric(12,2) not null default 0,
  status text not null default 'unpaid' check (status in ('unpaid', 'paid', 'overdue', 'partial')),
  due_date date not null,
  paid_at timestamptz,
  paid_amount numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  unique (merchant_id, bill_month)
);

-- ------------------------------------------------------------
-- 阶梯佣金规则
-- ------------------------------------------------------------
create table if not exists commission_tiers (
  id uuid primary key default gen_random_uuid(),
  min_monthly_orders integer not null,
  max_monthly_orders integer,
  commission_rate numeric(4,2) not null,
  label text,
  is_active boolean not null default true
);

insert into commission_tiers (min_monthly_orders, max_monthly_orders, commission_rate, label) values
  (0,   9,    0.15, '新商户'),
  (10,  29,   0.13, '稳定商户'),
  (30,  59,   0.11, '优质商户'),
  (60,  null, 0.09, '战略伙伴')
on conflict do nothing;

-- ------------------------------------------------------------
-- 函数：计算订单拆单金额
-- ------------------------------------------------------------
create or replace function calc_split_payment(
  p_subtotal numeric,
  p_deposit numeric,
  p_commission_rate numeric
) returns table (
  commission numeric,
  online_amount numeric,
  offline_amount numeric,
  payment_mode text
) as $$
declare
  v_commission numeric;
  v_online numeric;
  v_total numeric;
begin
  v_commission := round(p_subtotal * p_commission_rate, 2);
  v_total := p_subtotal + p_deposit;

  if v_total < 3000 then
    -- 小额：全额线上
    return query select v_commission, v_total, 0::numeric, 'online_full'::text;
  else
    -- 大额：拆单，线上 = 佣金 + 押金
    v_online := v_commission + p_deposit;
    return query select v_commission, v_online, round(v_total - v_online, 2), 'split'::text;
  end if;
end;
$$ language plpgsql immutable;

-- ------------------------------------------------------------
-- 函数：按阶梯获取商户佣金率
-- ------------------------------------------------------------
create or replace function get_merchant_commission_rate(p_merchant_id uuid)
returns numeric as $$
declare
  v_order_count integer;
  v_rate numeric;
begin
  -- 近 30 天已完成订单数
  select count(*) into v_order_count
  from orders
  where merchant_id = p_merchant_id
    and status = 'completed'
    and created_at > now() - interval '30 days';

  select ct.commission_rate into v_rate
  from commission_tiers ct
  where ct.is_active = true
    and v_order_count >= ct.min_monthly_orders
    and (ct.max_monthly_orders is null or v_order_count <= ct.max_monthly_orders)
  order by ct.min_monthly_orders desc
  limit 1;

  return coalesce(v_rate, 0.15);
end;
$$ language plpgsql stable;

-- ------------------------------------------------------------
-- 函数：记录佣金（订单确认时调用）
-- ------------------------------------------------------------
create or replace function record_commission(
  p_order_id uuid,
  p_channel commission_channel
) returns uuid as $$
declare
  v_order record;
  v_ledger_id uuid;
begin
  select id, merchant_id, commission_rate, commission_amount
  into v_order
  from orders where id = p_order_id;

  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  insert into commission_ledger (
    merchant_id, order_id, commission_rate, commission_amount, status, channel, collected_at
  ) values (
    v_order.merchant_id, v_order.id, v_order.commission_rate, v_order.commission_amount,
    'collected', p_channel, now()
  )
  on conflict (order_id) do update
    set status = 'collected', channel = p_channel, collected_at = now()
  returning id into v_ledger_id;

  return v_ledger_id;
end;
$$ language plpgsql;

-- ------------------------------------------------------------
-- 函数：从预付额度扣佣金（余额不足返回 false）
-- ------------------------------------------------------------
create or replace function deduct_commission_from_credit(
  p_merchant_id uuid,
  p_order_id uuid,
  p_amount numeric
) returns boolean as $$
declare
  v_balance numeric;
  v_new_balance numeric;
begin
  select credit_balance into v_balance
  from merchant_credits
  where merchant_id = p_merchant_id
  for update;

  if v_balance is null then
    return false;
  end if;

  if v_balance < p_amount then
    return false;
  end if;

  v_new_balance := v_balance - p_amount;

  update merchant_credits
  set credit_balance = v_new_balance,
      auto_suspended = (v_new_balance < low_balance_threshold),
      updated_at = now()
  where merchant_id = p_merchant_id;

  insert into merchant_credit_transactions (
    merchant_id, type, amount, balance_after, order_id, notes
  ) values (
    p_merchant_id, 'commission_deduct', -p_amount, v_new_balance, p_order_id, '订单佣金扣减'
  );

  perform record_commission(p_order_id, 'credit_balance');

  return true;
end;
$$ language plpgsql;

-- ------------------------------------------------------------
-- RLS
-- ------------------------------------------------------------
alter table order_payments enable row level security;
alter table offline_payment_verifications enable row level security;
alter table commission_ledger enable row level security;
alter table merchant_credits enable row level security;
alter table merchant_credit_transactions enable row level security;
alter table merchant_bills enable row level security;
alter table commission_tiers enable row level security;

-- 订单相关支付：订单所属用户或商户可读
create policy "order_payments_read" on order_payments
  for select using (
    exists (select 1 from orders o where o.id = order_id
      and (o.user_id = auth.uid() or o.merchant_id = my_merchant_id()))
    or is_admin()
  );
create policy "order_payments_admin" on order_payments
  for all using (is_admin()) with check (is_admin());

create policy "offline_verify_read" on offline_payment_verifications
  for select using (
    submitted_by = auth.uid()
    or exists (select 1 from orders o where o.id = order_id and o.merchant_id = my_merchant_id())
    or is_admin()
  );
create policy "offline_verify_insert" on offline_payment_verifications
  for insert with check (submitted_by = auth.uid());
create policy "offline_verify_admin" on offline_payment_verifications
  for all using (is_admin()) with check (is_admin());

create policy "commission_merchant_read" on commission_ledger
  for select using (merchant_id = my_merchant_id() or is_admin());
create policy "commission_admin_all" on commission_ledger
  for all using (is_admin()) with check (is_admin());

create policy "credits_merchant_read" on merchant_credits
  for select using (merchant_id = my_merchant_id() or is_admin());
create policy "credits_admin_all" on merchant_credits
  for all using (is_admin()) with check (is_admin());

create policy "credit_tx_read" on merchant_credit_transactions
  for select using (merchant_id = my_merchant_id() or is_admin());
create policy "credit_tx_admin" on merchant_credit_transactions
  for all using (is_admin()) with check (is_admin());

create policy "bills_merchant_read" on merchant_bills
  for select using (merchant_id = my_merchant_id() or is_admin());
create policy "bills_admin_all" on merchant_bills
  for all using (is_admin()) with check (is_admin());

create policy "tiers_public_read" on commission_tiers
  for select using (true);
create policy "tiers_admin_all" on commission_tiers
  for all using (is_admin()) with check (is_admin());
