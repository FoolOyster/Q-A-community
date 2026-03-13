const { pool } = require('../config/db');

function formatAnswerRow(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    questionId: row.question_id,
    content: row.content,
    authorId: row.author_id,
    authorName: row.author_name,
    voteCount: row.votes,
    isAccepted: Boolean(row.is_accepted),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function createAnswer(answer) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `
        INSERT INTO answers (content, question_id, author_id)
        VALUES (?, ?, ?)
      `,
      [answer.content, answer.questionId, answer.authorId]
    );

    await connection.execute(
      'UPDATE questions SET answer_count = answer_count + 1 WHERE id = ?',
      [answer.questionId]
    );

    await connection.commit();
    return result.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function listAnswersByQuestionId(questionId, options = {}) {
  const { sortBy = 'latest' } = options;

  let orderByClause = 'ORDER BY a.created_at DESC';

  if (sortBy === 'hot') {
    orderByClause = 'ORDER BY a.votes DESC, a.created_at DESC';
  } else if (sortBy === 'acceptedFirst') {
    orderByClause = 'ORDER BY a.is_accepted DESC, a.created_at DESC';
  }

  const [rows] = await pool.execute(
    `
      SELECT
        a.id,
        a.question_id,
        a.content,
        a.author_id,
        u.username AS author_name,
        a.votes,
        a.is_accepted,
        a.created_at,
        a.updated_at
      FROM answers a
      INNER JOIN users u ON a.author_id = u.id
      WHERE a.question_id = ?
      ${orderByClause}
    `,
    [questionId]
  );

  return rows.map(formatAnswerRow);
}

async function getAnswerById(answerId) {
  const [rows] = await pool.execute(
    `
      SELECT
        a.id,
        a.question_id,
        a.content,
        a.author_id,
        u.username AS author_name,
        a.votes,
        a.is_accepted,
        a.created_at,
        a.updated_at
      FROM answers a
      INNER JOIN users u ON a.author_id = u.id
      WHERE a.id = ?
      LIMIT 1
    `,
    [answerId]
  );

  return formatAnswerRow(rows[0]);
}

async function deleteAnswer(answer) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await connection.execute(
      'DELETE FROM votes WHERE target_type = ? AND target_id = ?',
      ['answer', answer.id]
    );

    const [result] = await connection.execute('DELETE FROM answers WHERE id = ?', [answer.id]);

    if (result.affectedRows > 0) {
      await connection.execute(
        'UPDATE questions SET answer_count = IF(answer_count > 0, answer_count - 1, 0) WHERE id = ?',
        [answer.questionId]
      );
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
  createAnswer,
  listAnswersByQuestionId,
  getAnswerById,
  deleteAnswer,
};
