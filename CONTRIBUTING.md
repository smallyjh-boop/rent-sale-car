# 贡献指南

## 开发流程

1. Fork 本仓库并克隆到本地
2. 创建分支：`git checkout -b feature/your-feature`
3. 提交改动：`git commit -m "feat: 你的改动"`
4. 推送：`git push origin feature/your-feature`
5. 创建 Pull Request

## 提交信息规范

使用 [Conventional Commits](https://www.conventionalcommits.org/)：

| 前缀 | 用途 |
|------|------|
| `feat:` | 新功能 |
| `fix:` | 修复 bug |
| `docs:` | 文档变更 |
| `refactor:` | 重构（不改功能） |
| `test:` | 测试相关 |
| `chore:` | 构建/工具变更 |

## 代码规范

- TypeScript strict 模式，禁止 `any`（除非有充分理由并注释）
- 组件用函数式 + Hooks
- 文件名 kebab-case，组件名 PascalCase
- 货币金额统一用 `numeric` / `DECIMAL`，不使用浮点存储
- 日期统一 UTC 存储，展示时转换时区
- 提交前必须通过类型检查：`pnpm typecheck`

## 目录约定

详见 [README.md](README.md) 的「目录结构」章节。

## 数据库变更

新增迁移文件放在 `supabase/migrations/`，命名格式：

```
006_描述性名称.sql
```

迁移文件必须幂等（使用 `if not exists` / `create or replace`）。
