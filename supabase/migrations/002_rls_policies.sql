-- ============================================================
-- 002_rls_policies.sql
-- 行级安全策略（Row Level Security）
-- 说明：使用 Supabase auth.uid() 作为当前用户
-- ============================================================

alter table users enable row level security;
alter table merchants enable row level security;
alter table vehicles enable row level security;
alter table vehicle_availability enable row level security;
alter table orders enable row level security;
alter table payments enable row level security;
alter table deposits enable row level security;
alter table handover_records enable row level security;
alter table reviews enable row level security;
alter table referral_rewards enable row level security;
alter table ads enable row level security;
alter table notifications enable row level security;
alter table settlements enable row level security;

-- ------------------------------------------------------------
-- 辅助函数
-- ------------------------------------------------------------
create or replace function current_role_of() returns user_role as $$
  select role from users where id = auth.uid();
$$ language sql stable security definer;

create or replace function is_admin() returns boolean as $$
  select coalesce((select role in ('admin','super_admin') from users where id = auth.uid()), false);
$$ language sql stable security definer;

create or replace function my_merchant_id() returns uuid as $$
  select id from merchants where user_id = auth.uid() limit 1;
$$ language sql stable security definer;

-- ------------------------------------------------------------
-- users
-- ------------------------------------------------------------
create policy "users_select_self_or_admin" on users
  for select using (id = auth.uid() or is_admin());

create policy "users_update_self" on users
  for update using (id = auth.uid()) with check (id = auth.uid());

create policy "users_admin_all" on users
  for all using (is_admin()) with check (is_admin());

-- ------------------------------------------------------------
-- merchants
-- 公开可读已审核通过的商户（用于C端展示）
-- ------------------------------------------------------------
create policy "merchants_public_read_approved" on merchants
  for select using (status = 'approved');

create policy "merchants_owner_read" on merchants
  for select using (user_id = auth.uid());

create policy "merchants_owner_update" on merchants
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "merchants_admin_all" on merchants
  for all using (is_admin()) with check (is_admin());

-- ------------------------------------------------------------
-- vehicles
-- 公开可读：仅上架状态 + 所属商户已审核
-- ------------------------------------------------------------
create policy "vehicles_public_read" on vehicles
  for select using (
    status = 'active'
    and exists (select 1 from merchants m where m.id = merchant_id and m.status = 'approved')
  );

create policy "vehicles_merchant_all" on vehicles
  for all using (merchant_id = my_merchant_id())
  with check (merchant_id = my_merchant_id());

create policy "vehicles_admin_all" on vehicles
  for all using (is_admin()) with check (is_admin());

-- ------------------------------------------------------------
-- vehicle_availability
-- ------------------------------------------------------------
create policy "availability_public_read" on vehicle_availability
  for select using (true);

create policy "availability_merchant_all" on vehicle_availability
  for all using (
    vehicle_id in (select id from vehicles where merchant_id = my_merchant_id())
  ) with check (
    vehicle_id in (select id from vehicles where merchant_id = my_merchant_id())
  );

create policy "availability_admin_all" on vehicle_availability
  for all using (is_admin()) with check (is_admin());

-- ------------------------------------------------------------
-- orders
-- ------------------------------------------------------------
create policy "orders_user_own" on orders
  for select using (user_id = auth.uid());

create policy "orders_merchant_own" on orders
  for select using (merchant_id = my_merchant_id());

create policy "orders_user_insert" on orders
  for insert with check (user_id = auth.uid());

create policy "orders_admin_all" on orders
  for all using (is_admin()) with check (is_admin());

-- 商户可更新自己订单的状态字段（确认/交接等）
create policy "orders_merchant_update" on orders
  for update using (merchant_id = my_merchant_id())
  with check (merchant_id = my_merchant_id());

-- ------------------------------------------------------------
-- payments / deposits / handover_records / reviews
-- ------------------------------------------------------------
create policy "payments_owner_read" on payments
  for select using (
    exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or o.merchant_id = my_merchant_id()))
    or is_admin()
  );
create policy "payments_admin_all" on payments
  for all using (is_admin()) with check (is_admin());

create policy "deposits_owner_read" on deposits
  for select using (
    exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or o.merchant_id = my_merchant_id()))
    or is_admin()
  );
create policy "deposits_admin_all" on deposits
  for all using (is_admin()) with check (is_admin());

create policy "handover_read" on handover_records
  for select using (
    exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or o.merchant_id = my_merchant_id()))
    or is_admin()
  );
create policy "handover_write" on handover_records
  for all using (
    exists (select 1 from orders o where o.id = order_id and o.merchant_id = my_merchant_id())
    or is_admin()
  ) with check (
    exists (select 1 from orders o where o.id = order_id and (o.merchant_id = my_merchant_id() or o.user_id = auth.uid()))
    or is_admin()
  );

create policy "reviews_public_read" on reviews
  for select using (true);
create policy "reviews_user_insert" on reviews
  for insert with check (
    user_id = auth.uid()
    and exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid() and o.status = 'completed')
  );
create policy "reviews_merchant_reply" on reviews
  for update using (merchant_id = my_merchant_id())
  with check (merchant_id = my_merchant_id());
create policy "reviews_admin_all" on reviews
  for all using (is_admin()) with check (is_admin());

-- ------------------------------------------------------------
-- referral / ads / notifications / settlements
-- ------------------------------------------------------------
create policy "referral_own" on referral_rewards
  for select using (referrer_id = auth.uid() or referee_id = auth.uid() or is_admin());
create policy "referral_admin_all" on referral_rewards
  for all using (is_admin()) with check (is_admin());

create policy "ads_public_read_active" on ads
  for select using (status = 'active');
create policy "ads_merchant_own" on ads
  for all using (merchant_id = my_merchant_id()) with check (merchant_id = my_merchant_id());
create policy "ads_admin_all" on ads
  for all using (is_admin()) with check (is_admin());

create policy "notifications_own" on notifications
  for select using (user_id = auth.uid());
create policy "notifications_own_update" on notifications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "settlements_merchant_own" on settlements
  for select using (merchant_id = my_merchant_id());
create policy "settlements_admin_all" on settlements
  for all using (is_admin()) with check (is_admin());
