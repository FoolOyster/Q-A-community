const { pool } = require('../config/db');

function formatCommentRow(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    answerId: row.answer_id,
    authorId: row.author_id,
    authorName: row.author_name,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function listCommentsByAnswerId(answerId, options = {}) {
  const { page = 1, pageSize = 10 } = options;
  const safePage = Math.max(Number(page) || 1, 1);
  const safePageSize = Math.min(Math.max(Number(pageSize) || 10, 1), 10);
  const offset = (safePage - 1) * safePageSize;

  const [rows] = await pool.execute(
    `
      SELECT
        c.id,
        c.answer_id,
        c.author_id,
        u.username AS author_name,
        c.content,
        c.created_at,
        c.updated_at
      FROM comments c
      INNER JOIN users u ON c.author_id = u.id
      WHERE c.answer_id = ?
      ORDER BY c.created_at DESC, c.id DESC
      LIMIT ${safePageSize} OFFSET ${offset}
    `,
    [answerId]
  );

  const [countRows] = await pool.execute(
    `
      SELECT COUNT(*) AS total
      FROM comments
      WHERE answer_id = ?
    `,
    [answerId]
  );

  return {
    list: rows.map(formatCommentRow),
    total: Number(countRows[0]?.total || 0),
  };
}

async function createComment(comment) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `
        INSERT INTO comments (answer_id, author_id, content)
        VALUES (?, ?, ?)
      `,
      [comment.answerId, comment.authorId, comment.content]
    );

    await connection.execute(
      'UPDATE answers SET comment_count = comment_count + 1 WHERE id = ?',
      [comment.answerId]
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

async function getCommentById(commentId) {
  const [rows] = await pool.execute(
    `
      SELECT
        c.id,
        c.answer_id,
        c.author_id,
        u.username AS author_name,
        c.content,
        c.created_at,
        c.updated_at
      FROM comments c
      INNER JOIN users u ON c.author_id = u.id
      WHERE c.id = ?
      LIMIT 1
    `,
    [commentId]
  );

  return formatCommentRow(rows[0]);
}

async function deleteComment(comment) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute('DELETE FROM comments WHERE id = ?', [comment.id]);

    if (result.affectedRows > 0) {
      await connection.execute(
        'UPDATE answers SET comment_count = IF(comment_count > 0, comment_count - 1, 0) WHERE id = ?',
        [comment.answerId]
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
  listCommentsByAnswerId,
  createComment,
  getCommentById,
  deleteComment,
};
