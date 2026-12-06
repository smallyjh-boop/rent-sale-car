-- ============================================================
-- 001_initial_schema.sql
-- 泰国租车中介平台 - 初始数据库结构
-- PostgreSQL / Supabase
-- ============================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- 枚举类型
-- ------------------------------------------------------------
create type user_role as enum ('user', 'merchant', 'admin', 'super_admin');
create type merchant_status as enum ('pending', 'approved', 'suspended', 'rejected');
create type vehicle_category as enum ('motorcycle', 'car');
create type vehicle_status as enum ('active', 'inactive', 'maintenance', 'rented');
create type order_status as enum (
  'pending_payment', 'confirmed', 'picked_up', 'in_progress',
  'returned', 'completed', 'cancelled', 'disputed', 'refunded'
);
create type payment_status as enum ('unpaid', 'paid', 'deposit_held', 'deposit_returned', 'refunded');
create type payment_type as enum ('rental', 'deposit', 'insurance', 'refund');
create type tx_status as enum ('pending', 'completed', 'failed', 'refunded');
create type deposit_status as enum ('held', 'partially_returned', 'returned', 'forfeited', 'disputed');
create type handover_type as enum ('pickup', 'return');
create type ad_type as enum ('homepage_banner', 'category_featured', 'search_top', 'city_page');
create type ad_status as enum ('active', 'expired', 'pending');
create type referral_status as enum ('pending', 'credited', 'expired');

-- ------------------------------------------------------------
-- 用户
-- ------------------------------------------------------------
create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  phone text unique,
  password_hash text,
  full_name text not null,
  avatar_url text,
  role user_role not null default 'user',
  locale text not null default 'th' check (locale in ('th','en','zh')),
  referral_code text unique,
  referred_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table users is '平台用户，含普通用户/商户/管理员';

-- ------------------------------------------------------------
-- 租车行（商户）
-- ------------------------------------------------------------
create table merchants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  business_name text not null,
  business_name_en text,
  business_license text,
  logo_url text,
  cover_image_url text,
  description text,
  city text not null,
  address text,
  address_lat numeric(10,8),
  address_lng numeric(11,8),
  phone text,
  line_id text,
  status merchant_status not null default 'pending',
  commission_rate numeric(4,2) not null default 0.15 check (commission_rate >= 0 and commission_rate <= 0.5),
  is_featured boolean not null default false,
  rating_avg numeric(3,2) not null default 0,
  review_count integer not null default 0,
  balance_due numeric(12,2) not null default 0,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

-- ------------------------------------------------------------
-- 车辆
-- ------------------------------------------------------------
create table vehicles (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  category vehicle_category not null,
  sub_category text,
  make text not null,
  model text not null,
  year integer not null check (year between 1990 and 2100),
  license_plate text not null,
  color text,
  engine_cc integer,
  transmission text check (transmission in ('auto','manual')),
  seats integer not null default 2,
  fuel_type text not null default 'gasoline',
  daily_rate numeric(10,2) not null check (daily_rate > 0),
  weekly_rate numeric(10,2),
  monthly_rate numeric(10,2),
  deposit_amount numeric(10,2) not null default 0,
  status vehicle_status not null default 'active',
  images text[] not null default '{}',
  features text[] not null default '{}',
  mileage integer not null default 0,
  insurance_expiry date,
  registration_expiry date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (merchant_id, license_plate)
);

-- ------------------------------------------------------------
-- 库存可用性（按天粒度，防超订核心表）
-- ------------------------------------------------------------
create table vehicle_availability (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  date date not null,
  is_available boolean not null default true,
  locked_by_order uuid,
  locked_until timestamptz,
  unique (vehicle_id, date)
);
comment on table vehicle_availability is '按天库存；locked_until 为支付锁定窗口，过期自动释放';

-- ------------------------------------------------------------
-- 订单
-- ------------------------------------------------------------
create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid not null references users(id),
  vehicle_id uuid not null references vehicles(id),
  merchant_id uuid not null references merchants(id),
  pickup_date date not null,
  return_date date not null,
  pickup_location text,
  return_location text,
  days_count integer not null check (days_count > 0),
  daily_rate numeric(10,2) not null,
  subtotal numeric(10,2) not null,
  insurance_fee numeric(10,2) not null default 0,
  delivery_fee numeric(10,2) not null default 0,
  discount_amount numeric(10,2) not null default 0,
  total_amount numeric(10,2) not null,
  deposit_amount numeric(10,2) not null default 0,
  commission_rate numeric(4,2) not null,
  commission_amount numeric(10,2) not null,
  merchant_payout numeric(10,2) not null,
  status order_status not null default 'pending_payment',
  payment_status payment_status not null default 'unpaid',
  voucher_code text unique,
  notes text,
  cancelled_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_dates check (return_date > pickup_date)
);

-- ------------------------------------------------------------
-- 支付记录
-- ------------------------------------------------------------
create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  payment_type payment_type not null,
  amount numeric(10,2) not null check (amount >= 0),
  currency text not null default 'THB',
  payment_method text,
  omise_charge_id text,
  status tx_status not null default 'pending',
  raw_response jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 押金
-- ------------------------------------------------------------
create table deposits (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  amount numeric(10,2) not null check (amount >= 0),
  status deposit_status not null default 'held',
  deduction_amount numeric(10,2) not null default 0,
  deduction_reason text,
  pickup_photos text[] not null default '{}',
  return_photos text[] not null default '{}',
  held_at timestamptz,
  returned_at timestamptz,
  created_at timestamptz not null default now(),
  unique (order_id)
);

-- ------------------------------------------------------------
-- 交接记录
-- ------------------------------------------------------------
create table handover_records (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  type handover_type not null,
  mileage integer,
  fuel_level integer check (fuel_level between 0 and 100),
  damages text[] not null default '{}',
  photos text[] not null default '{}',
  user_signature_url text,
  staff_signature_url text,
  recorded_by uuid references users(id),
  created_at timestamptz not null default now(),
  unique (order_id, type)
);

-- ------------------------------------------------------------
-- 评价
-- ------------------------------------------------------------
create table reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  user_id uuid not null references users(id),
  merchant_id uuid not null references merchants(id),
  vehicle_id uuid references vehicles(id),
  rating_vehicle integer check (rating_vehicle between 1 and 5),
  rating_service integer check (rating_service between 1 and 5),
  rating_overall integer not null check (rating_overall between 1 and 5),
  comment text,
  images text[] not null default '{}',
  reply text,
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  unique (order_id)
);

-- ------------------------------------------------------------
-- 推荐奖励
-- ------------------------------------------------------------
create table referral_rewards (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references users(id),
  referee_id uuid not null references users(id),
  referrer_reward_amount numeric(10,2) not null default 0,
  referee_reward_amount numeric(10,2) not null default 0,
  status referral_status not null default 'pending',
  order_id uuid references orders(id),
  credited_at timestamptz,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 广告位
-- ------------------------------------------------------------
create table ads (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  ad_type ad_type not null,
  city text,
  image_url text not null,
  target_url text,
  start_date date not null,
  end_date date not null,
  monthly_fee numeric(10,2) not null default 0,
  impressions integer not null default 0,
  clicks integer not null default 0,
  status ad_status not null default 'pending',
  created_at timestamptz not null default now(),
  constraint chk_ad_dates check (end_date > start_date)
);

-- ------------------------------------------------------------
-- 通知
-- ------------------------------------------------------------
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  data jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 结算单
-- ------------------------------------------------------------
create table settlements (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  order_count integer not null default 0,
  gross_amount numeric(12,2) not null default 0,
  commission_amount numeric(12,2) not null default 0,
  net_amount numeric(12,2) not null default 0,
  status text not null default 'pending' check (status in ('pending','paid','failed')),
  paid_at timestamptz,
  omise_transfer_id text,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 索引
-- ------------------------------------------------------------
create index idx_orders_user on orders(user_id);
create index idx_orders_merchant on orders(merchant_id);
create index idx_orders_status on orders(status);
create index idx_orders_pickup on orders(pickup_date);
create index idx_orders_created on orders(created_at desc);
create index idx_vehicles_merchant on vehicles(merchant_id);
create index idx_vehicles_category on vehicles(category);
create index idx_vehicles_status on vehicles(status);
create index idx_availability_vehicle_date on vehicle_availability(vehicle_id, date);
create index idx_availability_locked_until on vehicle_availability(locked_until) where locked_until is not null;
create index idx_payments_order on payments(order_id);
create index idx_payments_omise on payments(omise_charge_id);
create index idx_reviews_merchant on reviews(merchant_id);
create index idx_notifications_user_unread on notifications(user_id, is_read);
create index idx_merchants_status on merchants(status);
create index idx_merchants_city on merchants(city);

-- ------------------------------------------------------------
-- updated_at 自动更新触发器
-- ------------------------------------------------------------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_users_updated_at before update on users
  for each row execute function set_updated_at();
create trigger trg_merchants_updated_at before update on merchants
  for each row execute function set_updated_at();
create trigger trg_vehicles_updated_at before update on vehicles
  for each row execute function set_updated_at();
create trigger trg_orders_updated_at before update on orders
  for each row execute function set_updated_at();
