#!/bin/sh
set -e

BACKUP_DIR="/backups"
INTERVAL_HOURS="${BACKUP_INTERVAL_HOURS:-24}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"

mkdir -p "${BACKUP_DIR}"

echo "MySQL 自动备份服务已启动，间隔 ${INTERVAL_HOURS} 小时，保留 ${RETENTION_DAYS} 天"

while true
do
  TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
  BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql"

  echo "开始备份：${BACKUP_FILE}"
  mysqldump \
    -h"${DB_HOST}" \
    -P"${DB_PORT}" \
    -u"${DB_USER}" \
    -p"${DB_PASSWORD}" \
    --single-transaction \
    --quick \
    --routines \
    --triggers \
    "${DB_NAME}" > "${BACKUP_FILE}"

  gzip -f "${BACKUP_FILE}"
  find "${BACKUP_DIR}" -type f -name "*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete
  echo "备份完成：${BACKUP_FILE}.gz"

  sleep "$((INTERVAL_HOURS * 3600))"
done
