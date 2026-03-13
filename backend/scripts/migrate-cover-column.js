const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

async function migrateCoverColumn() {
  const dbName = process.env.DB_NAME || 'qa_community';
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: dbName,
  });

  try {
    await connection.execute('ALTER TABLE questions MODIFY cover TEXT NULL COMMENT ?', ['封面图地址']);
    console.log(`封面字段迁移完成：${dbName}.questions.cover -> TEXT`);
  } catch (error) {
    console.error('封面字段迁移失败：', error.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

migrateCoverColumn();
