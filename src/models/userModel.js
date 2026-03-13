const { pool } = require('../config/db');

async function findUserByUsername(username) {
  const [rows] = await pool.execute(
    'SELECT id, username, email, password, avatar, points, created_at FROM users WHERE username = ? LIMIT 1',
    [username]
  );

  return rows[0] || null;
}

async function findUserByEmail(email) {
  const [rows] = await pool.execute(
    'SELECT id, username, email, password, avatar, points, created_at FROM users WHERE email = ? LIMIT 1',
    [email]
  );

  return rows[0] || null;
}

async function createUser(user) {
  const { username, email, password } = user;

  const [result] = await pool.execute(
    'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
    [username, email, password]
  );

  return result.insertId;
}

async function findUserById(userId) {
  const [rows] = await pool.execute(
    'SELECT id, username, email, avatar, points, created_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  return rows[0] || null;
}

async function adjustUserPoints(executor, userId, delta) {
  await executor.execute('UPDATE users SET points = points + ? WHERE id = ?', [delta, userId]);
}

module.exports = {
  findUserByUsername,
  findUserByEmail,
  createUser,
  findUserById,
  adjustUserPoints,
};
