const { pool } = require('../config/db');
const { POINT_RULES } = require('../config/points');
const { adjustUserPoints } = require('./userModel');

async function findVote(userId, targetType, targetId) {
  const [rows] = await pool.execute(
    `
      SELECT id, user_id, target_type, target_id, created_at
      FROM votes
      WHERE user_id = ? AND target_type = ? AND target_id = ?
      LIMIT 1
    `,
    [userId, targetType, targetId]
  );

  return rows[0] || null;
}

async function createVote(userId, targetType, targetId) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `
        INSERT INTO votes (user_id, target_type, target_id)
        VALUES (?, ?, ?)
      `,
      [userId, targetType, targetId]
    );

    if (targetType === 'question') {
      const [targetRows] = await connection.execute(
        'SELECT author_id FROM questions WHERE id = ? LIMIT 1',
        [targetId]
      );
      await connection.execute(
        'UPDATE questions SET votes = votes + 1 WHERE id = ?',
        [targetId]
      );
      if (targetRows[0] && Number(targetRows[0].author_id) !== Number(userId)) {
        await adjustUserPoints(connection, targetRows[0].author_id, POINT_RULES.LIKE_QUESTION);
      }
    } else {
      const [targetRows] = await connection.execute(
        'SELECT author_id FROM answers WHERE id = ? LIMIT 1',
        [targetId]
      );
      await connection.execute(
        'UPDATE answers SET votes = votes + 1 WHERE id = ?',
        [targetId]
      );
      if (targetRows[0] && Number(targetRows[0].author_id) !== Number(userId)) {
        await adjustUserPoints(connection, targetRows[0].author_id, POINT_RULES.LIKE_ANSWER);
      }
    }

    await connection.commit();
    return result.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function removeVote(userId, targetType, targetId) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `
        DELETE FROM votes
        WHERE user_id = ? AND target_type = ? AND target_id = ?
      `,
      [userId, targetType, targetId]
    );

    if (result.affectedRows > 0) {
      if (targetType === 'question') {
        const [targetRows] = await connection.execute(
          'SELECT author_id FROM questions WHERE id = ? LIMIT 1',
          [targetId]
        );
        await connection.execute(
          'UPDATE questions SET votes = IF(votes > 0, votes - 1, 0) WHERE id = ?',
          [targetId]
        );
        if (targetRows[0] && Number(targetRows[0].author_id) !== Number(userId)) {
          await adjustUserPoints(connection, targetRows[0].author_id, -POINT_RULES.LIKE_QUESTION);
        }
      } else {
        const [targetRows] = await connection.execute(
          'SELECT author_id FROM answers WHERE id = ? LIMIT 1',
          [targetId]
        );
        await connection.execute(
          'UPDATE answers SET votes = IF(votes > 0, votes - 1, 0) WHERE id = ?',
          [targetId]
        );
        if (targetRows[0] && Number(targetRows[0].author_id) !== Number(userId)) {
          await adjustUserPoints(connection, targetRows[0].author_id, -POINT_RULES.LIKE_ANSWER);
        }
      }
    }

    await connection.commit();
    return result.affectedRows > 0;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function getVoteSummary(targetType, targetId, userId = null) {
  if (targetType === 'question') {
    const [rows] = await pool.execute(
      `
        SELECT
          votes,
          ${userId ? `EXISTS(
            SELECT 1 FROM votes
            WHERE user_id = ? AND target_type = 'question' AND target_id = ?
          )` : '0'} AS is_liked
        FROM questions
        WHERE id = ?
        LIMIT 1
      `,
      userId ? [userId, targetId, targetId] : [targetId]
    );

    if (!rows[0]) {
      return null;
    }

    return {
      voteCount: Number(rows[0].votes || 0),
      isLiked: Boolean(rows[0].is_liked),
    };
  }

  const [rows] = await pool.execute(
    `
      SELECT
        votes,
        ${userId ? `EXISTS(
          SELECT 1 FROM votes
          WHERE user_id = ? AND target_type = 'answer' AND target_id = ?
        )` : '0'} AS is_liked
      FROM answers
      WHERE id = ?
      LIMIT 1
    `,
    userId ? [userId, targetId, targetId] : [targetId]
  );

  if (!rows[0]) {
    return null;
  }

  return {
    voteCount: Number(rows[0].votes || 0),
    isLiked: Boolean(rows[0].is_liked),
  };
}

module.exports = {
  findVote,
  createVote,
  removeVote,
  getVoteSummary,
};
