const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

/**
 * 初始化数据库：
 * 1. 连接 MySQL 服务
 * 2. 创建数据库
 * 3. 执行建表 SQL
 */
async function initDatabase() {
  const schemaPath = path.join(__dirname, '../sql/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  const dbName = process.env.DB_NAME || 'qa_community';
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` DEFAULT CHARACTER SET utf8mb4 DEFAULT COLLATE utf8mb4_unicode_ci;`
    );

    const normalizedSql = schemaSql.replace(/`qa_community`/g, `\`${dbName}\``);
    await connection.query(normalizedSql);

    console.log(`数据库初始化完成：${dbName}`);
  } catch (error) {
    console.error('数据库初始化失败：', error.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

initDatabase();
