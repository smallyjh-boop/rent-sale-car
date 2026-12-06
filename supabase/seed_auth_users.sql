-- ============================================================
-- seed_auth_users.sql
-- 创建测试登录账号（Supabase Auth）
-- 密码统一为: Test123456!
-- 注意：必须在 seed.sql 之后执行；使用 Supabase 本地开发环境
-- ============================================================

-- 使用 crypt() 生成 bcrypt 密码哈希（Supabase 自带 pgcrypto）
-- 说明：auth.users 是 Supabase 内置表，需 service_role 或本地环境直接插入

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data, is_super_admin
) values
  ('00000000-0000-4000-a000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'admin@rental.local', crypt('Test123456!', gen_salt('bf')), now(), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Platform Admin"}', false),
  ('00000000-0000-4000-a000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'user1@rental.local', crypt('Test123456!', gen_salt('bf')), now(), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Somchai Jaidee"}', false),
  ('00000000-0000-4000-a000-000000000011', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'merchant1@rental.local', crypt('Test123456!', gen_salt('bf')), now(), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Nok Owner"}', false),
  ('00000000-0000-4000-a000-000000000012', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'merchant2@rental.local', crypt('Test123456!', gen_salt('bf')), now(), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Pai Owner"}', false)
on conflict (id) do nothing;

-- 同步 identities（Supabase 登录必需）
insert into auth.identities (
  id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
)
select
  gen_random_uuid(),
  u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email),
  'email',
  u.email,
  now(), now(), now()
from auth.users u
where u.email in (
  'admin@rental.local', 'user1@rental.local',
  'merchant1@rental.local', 'merchant2@rental.local'
)
on conflict do nothing;
