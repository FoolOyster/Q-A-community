#!/bin/sh
set -e

echo "等待数据库连接..."
node scripts/wait-for-db.js

echo "初始化数据库结构..."
node scripts/init-db.js

echo "执行数据库迁移..."
node scripts/migrate-cover-column.js
node scripts/migrate-comments.js
node scripts/migrate-notifications.js
node scripts/migrate-point-records.js

echo "优化数据库索引..."
node scripts/optimize-db.js

echo "启动后端服务..."
node src/app.js
