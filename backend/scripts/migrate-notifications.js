const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

async function migrateNotifications() {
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
        CREATE TABLE IF NOT EXISTS notifications (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '通知ID',
          user_id BIGINT UNSIGNED NOT NULL COMMENT '通知接收者ID',
          actor_id BIGINT UNSIGNED DEFAULT NULL COMMENT '触发通知的用户ID',
          type VARCHAR(50) NOT NULL COMMENT '通知类型',
          title VARCHAR(100) NOT NULL COMMENT '通知标题',
          content VARCHAR(255) NOT NULL COMMENT '通知内容',
          related_question_id BIGINT UNSIGNED DEFAULT NULL COMMENT '关联问题ID',
          related_answer_id BIGINT UNSIGNED DEFAULT NULL COMMENT '关联回答ID',
          is_read TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否已读',
          read_at DATETIME DEFAULT NULL COMMENT '已读时间',
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
          PRIMARY KEY (id),
          KEY idx_notifications_user_created_at (user_id, created_at),
          KEY idx_notifications_user_is_read_created_at (user_id, is_read, created_at),
          CONSTRAINT fk_notifications_user_id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
          CONSTRAINT fk_notifications_actor_id FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
          CONSTRAINT fk_notifications_related_question_id FOREIGN KEY (related_question_id) REFERENCES questions (id) ON DELETE SET NULL ON UPDATE CASCADE,
          CONSTRAINT fk_notifications_related_answer_id FOREIGN KEY (related_answer_id) REFERENCES answers (id) ON DELETE SET NULL ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='通知表'
      `
    );

    console.log(`通知功能迁移完成：${dbName}`);
  } catch (error) {
    console.error('通知功能迁移失败：', error.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

migrateNotifications();
