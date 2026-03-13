const { pool } = require('../config/db');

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
      await connection.execute(
        'UPDATE questions SET votes = votes + 1 WHERE id = ?',
        [targetId]
      );
    } else {
      await connection.execute(
        'UPDATE answers SET votes = votes + 1 WHERE id = ?',
        [targetId]
      );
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
        await connection.execute(
          'UPDATE questions SET votes = IF(votes > 0, votes - 1, 0) WHERE id = ?',
          [targetId]
        );
      } else {
        await connection.execute(
          'UPDATE answers SET votes = IF(votes > 0, votes - 1, 0) WHERE id = ?',
          [targetId]
        );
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

module.exports = {
  findVote,
  createVote,
  removeVote,
};
