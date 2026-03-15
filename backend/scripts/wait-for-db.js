const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const MAX_RETRIES = Number(process.env.DB_WAIT_RETRIES || 30);
const RETRY_DELAY_MS = Number(process.env.DB_WAIT_DELAY_MS || 2000);

async function waitForDatabase() {
  let lastError = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const connection = await mysql.createConnection({
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
      });
      await connection.ping();
      await connection.end();
      console.log(`数据库已就绪，第 ${attempt} 次检查成功`);
      return;
    } catch (error) {
      lastError = error;
      console.log(`等待数据库启动中，第 ${attempt}/${MAX_RETRIES} 次检查失败：${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }

  throw lastError || new Error('数据库连接失败');
}

waitForDatabase().catch((error) => {
  console.error('数据库等待失败：', error.message);
  process.exit(1);
});
