const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

async function migrateComments() {
  const dbName = process.env.DB_NAME || 'qa_community';
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: dbName,
    multipleStatements: true,
  });

  try {
    const [columnRows] = await connection.execute(
      `
        SELECT COUNT(*) AS total
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = ?
          AND TABLE_NAME = 'answers'
          AND COLUMN_NAME = 'comment_count'
      `,
      [dbName]
    );

    if (!Number(columnRows[0]?.total || 0)) {
      await connection.execute(
        `
          ALTER TABLE answers
          ADD COLUMN comment_count INT NOT NULL DEFAULT 0 COMMENT '评论数'
        `
      );
    }

    await connection.execute(
      `
        CREATE TABLE IF NOT EXISTS comments (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '评论ID',
          answer_id BIGINT UNSIGNED NOT NULL COMMENT '所属回答ID',
          author_id BIGINT UNSIGNED NOT NULL COMMENT '评论作者ID',
          content VARCHAR(500) NOT NULL COMMENT '评论内容',
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
          PRIMARY KEY (id),
          KEY idx_comments_answer_id (answer_id),
          KEY idx_comments_author_id (author_id),
          KEY idx_comments_answer_created_at (answer_id, created_at),
          KEY idx_comments_author_created_at (author_id, created_at),
          CONSTRAINT fk_comments_answer_id FOREIGN KEY (answer_id) REFERENCES answers (id) ON DELETE CASCADE ON UPDATE CASCADE,
          CONSTRAINT fk_comments_author_id FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评论表'
      `
    );

    await connection.execute(
      `
        UPDATE answers a
        LEFT JOIN (
          SELECT answer_id, COUNT(*) AS comment_total
          FROM comments
          GROUP BY answer_id
        ) c ON c.answer_id = a.id
        SET a.comment_count = COALESCE(c.comment_total, 0)
      `
    );

    console.log(`评论功能迁移完成：${dbName}`);
  } catch (error) {
    console.error('评论功能迁移失败：', error.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

migrateComments();
