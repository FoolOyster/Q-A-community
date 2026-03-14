const { pool } = require('../config/db');

function formatRankingRow(row) {
  if (!row) {
    return null;
  }

  return {
    rank: Number(row.rank),
    id: row.id,
    username: row.username,
    avatar: row.avatar,
    points: Number(row.points || 0),
    createdAt: row.created_at,
  };
}

async function listPointsRanking(options = {}) {
  const { page = 1, pageSize = 10 } = options;
  const safePage = Math.max(Number(page) || 1, 1);
  const safePageSize = Math.min(Math.max(Number(pageSize) || 10, 1), 20);
  const offset = (safePage - 1) * safePageSize;

  const [rows] = await pool.execute(
    `
      SELECT
        ranked.id,
        ranked.username,
        ranked.avatar,
        ranked.points,
        ranked.created_at,
        ranked.rank
      FROM (
        SELECT
          u.id,
          u.username,
          u.avatar,
          u.points,
          u.created_at,
          ROW_NUMBER() OVER (ORDER BY u.points DESC, u.created_at ASC, u.id ASC) AS rank
        FROM users u
      ) ranked
      ORDER BY ranked.points DESC, ranked.created_at ASC, ranked.id ASC
      LIMIT ${safePageSize} OFFSET ${offset}
    `
  );

  const [countRows] = await pool.execute('SELECT COUNT(*) AS total FROM users');

  return {
    list: rows.map(formatRankingRow),
    total: Number(countRows[0]?.total || 0),
  };
}

async function getUserPointsRank(userId) {
  const [rows] = await pool.execute(
    `
      SELECT
        current_user.id,
        (
          SELECT COUNT(*)
          FROM users ranked_user
          WHERE ranked_user.points > current_user.points
             OR (ranked_user.points = current_user.points AND ranked_user.created_at < current_user.created_at)
             OR (ranked_user.points = current_user.points AND ranked_user.created_at = current_user.created_at AND ranked_user.id < current_user.id)
        ) + 1 AS rank
      FROM users current_user
      WHERE current_user.id = ?
      LIMIT 1
    `,
    [userId]
  );

  if (!rows[0]) {
    return null;
  }

  return Number(rows[0].rank);
}

module.exports = {
  listPointsRanking,
  getUserPointsRank,
};
