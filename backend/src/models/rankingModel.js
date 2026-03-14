const { pool } = require('../config/db');
const MAX_RANKING_USERS = 30;
const DAILY_RANKING_TYPE = 'daily';
const TOTAL_RANKING_TYPE = 'total';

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
  const { page = 1, pageSize = 10, type = TOTAL_RANKING_TYPE } = options;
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

  if (type === DAILY_RANKING_TYPE) {
    const [rows] = await pool.execute(
      `
        SELECT
          daily_rows.id,
          daily_rows.username,
          daily_rows.avatar,
          daily_rows.daily_points AS points,
          daily_rows.created_at,
          daily_rows.rank_position
        FROM (
          SELECT
            (@daily_rank := @daily_rank + 1) AS rank_position,
            ranked_source.id,
            ranked_source.username,
            ranked_source.avatar,
            ranked_source.daily_points,
            ranked_source.created_at
          FROM (
            SELECT
              u.id,
              u.username,
              u.avatar,
              u.created_at,
              SUM(pr.delta) AS daily_points
            FROM users u
            INNER JOIN point_records pr ON pr.user_id = u.id
            WHERE pr.delta > 0
              AND pr.created_at >= CURDATE()
              AND pr.created_at < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
            GROUP BY u.id, u.username, u.avatar, u.created_at
            ORDER BY daily_points DESC, u.created_at ASC, u.id ASC
            LIMIT ${finalLimit} OFFSET ${offset}
          ) ranked_source
          CROSS JOIN (SELECT @daily_rank := ${offset}) AS rank_seed
        ) daily_rows
      `
    );

    const [countRows] = await pool.execute(
      `
        SELECT COUNT(*) AS total
        FROM (
          SELECT u.id
          FROM users u
          INNER JOIN point_records pr ON pr.user_id = u.id
          WHERE pr.delta > 0
            AND pr.created_at >= CURDATE()
            AND pr.created_at < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
          GROUP BY u.id
        ) ranked_total
      `
    );

    return {
      list: rows.map(formatRankingRow),
      total: Math.min(Number(countRows[0]?.total || 0), MAX_RANKING_USERS),
    };
  }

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
  return getUserRankingPosition(userId, TOTAL_RANKING_TYPE);
}

async function getUserRankingPosition(userId, type = TOTAL_RANKING_TYPE) {
  if (type === DAILY_RANKING_TYPE) {
    const [targetRows] = await pool.execute(
      `
        SELECT COALESCE(SUM(delta), 0) AS daily_points
        FROM point_records
        WHERE user_id = ?
          AND delta > 0
          AND created_at >= CURDATE()
          AND created_at < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
      `,
      [userId]
    );

    const targetDailyPoints = Number(targetRows[0]?.daily_points || 0);

    if (targetDailyPoints <= 0) {
      return null;
    }

    const [rows] = await pool.execute(
      `
        SELECT COUNT(*) + 1 AS rank_position
        FROM (
          SELECT
            u.id,
            u.created_at,
            SUM(pr.delta) AS daily_points
          FROM users u
          INNER JOIN point_records pr ON pr.user_id = u.id
          WHERE pr.delta > 0
            AND pr.created_at >= CURDATE()
            AND pr.created_at < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
          GROUP BY u.id, u.created_at
        ) compared_rank
        INNER JOIN users target_user ON target_user.id = ?
        WHERE compared_rank.daily_points > ?
           OR (compared_rank.daily_points = ? AND compared_rank.created_at < target_user.created_at)
           OR (compared_rank.daily_points = ? AND compared_rank.created_at = target_user.created_at AND compared_rank.id < target_user.id)
      `,
      [userId, targetDailyPoints, targetDailyPoints, targetDailyPoints]
    );

    const rankPosition = Number(rows[0]?.rank_position || 0);

    if (!rankPosition || rankPosition > MAX_RANKING_USERS) {
      return null;
    }

    return rankPosition;
  }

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
  getUserRankingPosition,
};
