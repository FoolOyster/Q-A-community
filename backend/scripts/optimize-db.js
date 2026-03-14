const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

async function optimizeDatabase() {
  const sqlPath = path.join(__dirname, '../sql/performance-indexes.sql');
  const rawSql = fs.readFileSync(sqlPath, 'utf8');
  const dbName = process.env.DB_NAME || 'qa_community';
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  try {
    const statements = rawSql
      .replace(/`qa_community`/g, `\`${dbName}\``)
      .split(';')
      .map((item) => item.trim())
      .filter(Boolean);

    for (const statement of statements) {
      try {
        await connection.query(statement);
      } catch (error) {
        if (
          !error.message.includes('Duplicate key name') &&
          !error.message.includes("doesn't exist")
        ) {
          throw error;
        }
      }
    }

    console.log(`数据库索引优化完成：${dbName}`);
  } catch (error) {
    console.error('数据库索引优化失败：', error.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

optimizeDatabase();
