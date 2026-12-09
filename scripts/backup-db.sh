#!/usr/bin/env bash
# ============================================================
# 数据库备份脚本
# 用法：./scripts/backup-db.sh [备份目录]
# 建议：加入 crontab 每天凌晨 3 点执行
#   0 3 * * * /opt/thai-rental/scripts/backup-db.sh /var/backups/thai-rental
# ============================================================
set -euo pipefail

BACKUP_DIR="${1:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
FILENAME="thai_rental_${TIMESTAMP}.sql.gz"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "错误：未设置 DATABASE_URL 环境变量" >&2
  echo "示例：export DATABASE_URL='postgresql://postgres:password@db.xxx.supabase.co:5432/postgres'" >&2
  exit 1
fi

mkdir -p "${BACKUP_DIR}"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] 开始备份..."
pg_dump "${DATABASE_URL}" \
  --no-owner \
  --no-privileges \
  --clean \
  --if-exists \
  | gzip > "${BACKUP_DIR}/${FILENAME}"

SIZE=$(du -h "${BACKUP_DIR}/${FILENAME}" | cut -f1)
echo "[$(date '+%Y-%m-%d %H:%M:%S')] 备份完成：${FILENAME} (${SIZE})"

# 清理旧备份
echo "清理 ${RETENTION_DAYS} 天前的备份..."
find "${BACKUP_DIR}" -name "thai_rental_*.sql.gz" -mtime "+${RETENTION_DAYS}" -delete

echo "[$(date '+%Y-%m-%d %H:%M:%S')] 完成"
