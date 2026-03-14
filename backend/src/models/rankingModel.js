const { pool } = require('../config/db');
const MAX_RANKING_USERS = 30;

function formatRankingRow(row) {
  if (!row) {
    return null;
  }

  return {
    rank: Number(row.rank_position),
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
  const remainingCount = Math.max(MAX_RANKING_USERS - offset, 0);

  if (remainingCount === 0) {
    return {
      list: [],
      total: MAX_RANKING_USERS,
    };
  }

  const finalLimit = Math.min(safePageSize, remainingCount);

  const [rows] = await pool.execute(
    `
      SELECT
        u.id,
        u.username,
        u.avatar,
        u.points,
        u.created_at,
        (
          SELECT COUNT(*)
          FROM users u2
          WHERE u2.points > u.points
             OR (u2.points = u.points AND u2.created_at < u.created_at)
             OR (u2.points = u.points AND u2.created_at = u.created_at AND u2.id < u.id)
        ) + 1 AS rank_position
      FROM users u
      ORDER BY u.points DESC, u.created_at ASC, u.id ASC
      LIMIT ${finalLimit} OFFSET ${offset}
    `
  );

  const [countRows] = await pool.execute('SELECT COUNT(*) AS total FROM users');
  const total = Math.min(Number(countRows[0]?.total || 0), MAX_RANKING_USERS);

  return {
    list: rows.map(formatRankingRow),
    total,
  };
}

async function getUserPointsRank(userId) {
  const [rows] = await pool.execute(
    `
      SELECT
        target_user.id,
        (
          SELECT COUNT(*)
          FROM users compared_user
          WHERE compared_user.points > target_user.points
             OR (compared_user.points = target_user.points AND compared_user.created_at < target_user.created_at)
             OR (compared_user.points = target_user.points AND compared_user.created_at = target_user.created_at AND compared_user.id < target_user.id)
        ) + 1 AS rank_position
      FROM users target_user
      WHERE target_user.id = ?
      LIMIT 1
    `,
    [userId]
  );

  if (!rows[0]) {
    return null;
  }

  const rankPosition = Number(rows[0].rank_position);

  if (rankPosition > MAX_RANKING_USERS) {
    return null;
  }

  return rankPosition;
}

module.exports = {
  listPointsRanking,
  getUserPointsRank,
};
