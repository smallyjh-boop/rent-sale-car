# 泰北租车 · Thai Rental Platform

> 面向泰国北部（清迈 / 清莱 / 拜县 / 夜丰颂）的**租车与摩托车中介平台**。
> 聚合本地独立租车行，以统一定价与服务标准运营，平台收取佣金与广告费。

[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)](https://nextjs.org/)
[![React Native](https://img.shields.io/badge/React%20Native-Expo-61dafb.svg)](https://expo.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ecf8e.svg)](https://supabase.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 项目简介

中小型租车行在泰北有大量供给，但存在**价格不透明、押金纠纷多、保险条款模糊、外国游客沟通困难**等痛点。
本项目通过「标准化聚合」解决这些问题，核心设计：

| 特性 | 说明 |
|------|------|
| **标准化准入** | 统一保险要求、押金规则、车况标准、取消政策 |
| **拆单支付** | 线上只收「佣金 + 押金」，余款线下付车行，大幅降低大额订单手续费 |
| **押金托管** | 押金由平台代收代退，构成对商户的结构性约束 |
| **佣金保障** | 线上收取金额始终 ≥ 佣金，佣金永不落空 |
| **多语言** | 泰语 / 英语 / 中文 |

### 拆单支付模型

```
订单总额 30,000 泰铢（汽车月租）

  ① 线上支付（预订时）  10,640  = 佣金 2,640 + 押金 8,000
  ② 线下支付（取车时）  19,360  → 现金 / 转账给车行
  ③ 押金退还（还车后）   8,000  → 平台退还用户

  全额线上手续费(3%)：900 泰铢
  拆单后手续费：      319 泰铢   → 节省 65%
```

---

## 技术栈

| 层 | 技术 |
|----|------|
| 包管理 | pnpm workspaces + Turborepo |
| C端 Web | Next.js 14 (App Router) + Tailwind CSS |
| C端 App | React Native + Expo Router |
| 商户端 / Admin | Next.js 14 |
| 数据库 | Supabase (PostgreSQL 15) + Row Level Security |
| 支付 | Omise（可选，未配置时自动走 mock） |
| 语言 | TypeScript (strict) |

---

## 目录结构

```
thai-rental-platform/
├── apps/
│   ├── web/          C端 Web（搜索/预订/支付/订单）
│   ├── app/          C端 App（Expo / React Native）
│   ├── merchant/     商户端（车队/库存/订单/交接/结算/佣金）
│   └── admin/        平台端（审核/结算/仲裁/佣金/账单/凭证核验）
├── packages/
│   ├── shared/       常量、计价、日期、支付拆单逻辑
│   ├── database/     Supabase 客户端与类型定义
│   ├── api-client/   API 请求封装
│   ├── ui/           共享 UI 组件
│   ├── i18n/         泰/英/中 三语字典
│   └── config/       共享 TS / Tailwind 配置
└── supabase/
    ├── migrations/   6 个数据库迁移
    ├── seed.sql      种子数据
    └── seed_auth_users.sql  测试账号
```

---

## 数据库设计

**20 张表 / 52 条 RLS 策略 / 14 个函数**

| 迁移 | 内容 |
|------|------|
| `001_initial_schema` | 用户、商户、车辆、库存、订单、支付、押金、交接、评价、广告、通知 |
| `002_rls_policies` | 全表行级安全（用户/商户/Admin 三级隔离） |
| `003_booking_functions` | 防超订锁、阶梯计价、订单号生成、库存超时释放 |
| `004_payment_modes` | 支付记录、佣金台账、商户信用、月度账单、阶梯佣金 |
| `005_auto_suspend` | 余额不足自动停单、逾期标记、账单结清 |

### 防超订机制

`lock_vehicle_dates()` 以按天粒度对 `vehicle_availability` 加行锁，
支付窗口 15 分钟，超时由定时任务自动释放库存。

---

## 快速开始

### 前置要求

- Node.js 20+
- pnpm 9+
- [Supabase CLI](https://supabase.com/docs/guides/cli)（本地开发需要 Docker）

### 启动步骤

```bash
# 1. 安装依赖
pnpm install

# 2. 启动本地数据库（会执行全部迁移）
supabase start
supabase db reset

# 3. 创建测试账号（密码统一为 Test123456!）
psql "$(supabase db url)" -f supabase/seed_auth_users.sql

# 4. 配置环境变量
cp apps/web/.env.example apps/web/.env.local
# 填入 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY

# 5. 启动开发服务器
pnpm dev            # 同时启动 web:3000 / merchant:3001 / admin:3002
```

### 测试账号

| 角色 | 邮箱 | 密码 |
|------|------|------|
| 用户 | `user1@rental.local` | `Test123456!` |
| 商户 | `merchant1@rental.local` | `Test123456!` |
| 管理员 | `admin@rental.local` | `Test123456!` |

---

## 环境变量

| 变量 | 必需 | 说明 |
|------|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase 项目地址 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | 匿名密钥 |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | 服务端密钥（仅服务端使用） |
| `OMISE_SECRET_KEY` | ⬜ | 留空则支付走 mock 模式 |
| `SLIP_API_KEY` | ⬜ | 留空则转账凭证走人工审核 |

---

## 支付方式

| 方式 | 场景 | 手续费 | 处理 |
|------|------|--------|------|
| 信用卡 | 线上 | ~3% | Omise / mock |
| PromptPay | 线上 | ~1% | Omise / mock |
| 银行转账（到平台） | 线上 | 0 | 凭证核验（API 或人工） |
| 银行转账（到商户） | 线下 | 0 | 商户确认 |
| 现金付商户 | 线下 | 0 | 商户确认 |

---

## 佣金体系

阶梯佣金（按商户近 30 天订单量自动调整）：

| 月订单量 | 佣金率 |
|---------|--------|
| 0–9 | 15% |
| 10–29 | 13% |
| 30–59 | 11% |
| 60+ | 9% |

佣金收取三渠道：

1. **线上定金直接扣**（主力）— 佣金含在线上款中，零风险
2. **商户月度账单**（补充）— 全额线下订单进台账，次月 7 日到期
3. **预付佣金额度**（成长期）— 商户充值，每单扣减，余额不足自动停单

---

## 开发

```bash
pnpm dev              # 全部启动
pnpm dev:web          # 仅 C端 Web
pnpm dev:merchant     # 仅商户端
pnpm dev:admin        # 仅平台端
pnpm build            # 构建全部
pnpm lint             # 代码检查
```

App 开发：

```bash
cd apps/app
npx expo start
```

---

## 文档

| 文档 | 说明 |
|------|------|
| [业务可行性报告](docs/可行性分析报告.md) | 市场分析、竞品拆解、商业模型、冷启动策略 |
| [技术方案与开发计划](docs/技术方案与开发计划.md) | 架构设计、数据库、API、四端功能、部署 |
| [支付与佣金模式设计](docs/支付与佣金模式设计.md) | 拆单支付、防跑单机制、佣金收取 |
| [部署指南](docs/部署指南.md) | Vercel/Docker 部署、数据库迁移、定时任务、上线清单 |

---

## 项目状态

| 模块 | 状态 |
|------|------|
| 数据库与迁移 | ✅ 完成 |
| C端 Web | ✅ 完成 |
| 商户端 | ✅ 完成 |
| 平台 Admin | ✅ 完成 |
| React Native App | ✅ 完成 |
| 支付（mock + Omise 双模式） | ✅ 完成 |
| 佣金与结算体系 | ✅ 完成 |
| 单元测试 | ⬜ 待补充 |
| 生产部署 | ⬜ 待配置 |

---

## License

MIT
