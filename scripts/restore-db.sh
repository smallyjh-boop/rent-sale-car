#!/usr/bin/env bash
# ============================================================
# 数据库恢复脚本
# 用法：./scripts/restore-db.sh backups/thai_rental_20261209_030000.sql.gz
# ⚠️ 警告：会覆盖现有数据，请先确认
# ============================================================
set -euo pipefail

BACKUP_FILE="${1:-}"

if [ -z "${BACKUP_FILE}" ]; then
  echo "用法：$0 <备份文件路径>" >&2
  exit 1
fi

if [ ! -f "${BACKUP_FILE}" ]; then
  echo "错误：文件不存在 ${BACKUP_FILE}" >&2
  exit 1
fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "错误：未设置 DATABASE_URL" >&2
  exit 1
fi

echo "⚠️  即将用以下备份恢复数据库："
echo "    ${BACKUP_FILE}"
echo ""
read -p "确认继续？输入 yes 继续：" CONFIRM
if [ "${CONFIRM}" != "yes" ]; then
  echo "已取消"
  exit 0
fi

echo "[$(date '+%Y-%m-%d %H:%M:%S')] 开始恢复..."
gunzip -c "${BACKUP_FILE}" | psql "${DATABASE_URL}"
echo "[$(date '+%Y-%m-%d %H:%M:%S')] 恢复完成"
