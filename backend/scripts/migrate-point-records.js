const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

async function migratePointRecords() {
  const dbName = process.env.DB_NAME || 'qa_community';
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: dbName,
  });

  try {
    await connection.execute(
      `
        CREATE TABLE IF NOT EXISTS point_records (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '积分流水ID',
          user_id BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
          delta INT NOT NULL COMMENT '积分变化值',
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
          PRIMARY KEY (id),
          KEY idx_point_records_user_created_at (user_id, created_at),
          KEY idx_point_records_created_at_user_delta (created_at, user_id, delta),
          CONSTRAINT fk_point_records_user_id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='积分流水表'
      `
    );

    console.log(`积分流水迁移完成：${dbName}`);
  } catch (error) {
    console.error('积分流水迁移失败：', error.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

migratePointRecords();
