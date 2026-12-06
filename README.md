# 泰国北部租车中介平台

Monorepo 项目骨架。技术栈：Next.js 14 + React Native (Expo) + Supabase + Omise。

## 目录结构

```
apps/
  web/        C端 Web       (Next.js 14)
  app/        C端 App       (Expo / React Native)
  merchant/   商户端        (Next.js 14)
  admin/      平台 Admin 端 (Next.js 14)
packages/
  ui/         共享组件库
  database/   Supabase 客户端与类型
  api-client/ API 请求封装
  shared/     工具函数与常量
  i18n/       多语言
  config/     共享配置
supabase/
  migrations/ 数据库迁移
  seed.sql    种子数据
```

## 快速开始

```bash
pnpm install
supabase start
supabase db reset
pnpm dev
```

## 开发进度

见根目录 `PROJECT_STATUS.md`。
