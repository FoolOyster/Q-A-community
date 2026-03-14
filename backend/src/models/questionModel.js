const { pool } = require('../config/db');
const { POINT_RULES } = require('../config/points');
const { adjustUserPoints } = require('./userModel');

function formatQuestionRow(row) {
  if (!row) {
    return null;
  }

  let parsedTags = [];

  if (row.tags) {
    if (Array.isArray(row.tags)) {
      parsedTags = row.tags;
    } else {
      try {
        parsedTags = JSON.parse(row.tags);
      } catch (error) {
        parsedTags = [];
      }
    }
  }

  return {
    id: row.id,
    title: row.title,
    content: row.content,
    tags: parsedTags,
    cover: row.cover,
    authorId: row.author_id,
    authorName: row.author_name,
    views: row.views,
    answerCount: row.answer_count,
    voteCount: row.votes,
    isSolved: Boolean(row.is_solved),
    isLiked: Boolean(row.is_liked),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function createQuestion(question) {
  const { title, content, tags, cover, authorId } = question;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `
        INSERT INTO questions (title, content, tags, cover, author_id)
        VALUES (?, ?, ?, ?, ?)
      `,
      [title, content, JSON.stringify(tags || []), cover || null, authorId]
    );

    await adjustUserPoints(connection, authorId, POINT_RULES.CREATE_QUESTION);

    await connection.commit();
    return result.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function getQuestionById(questionId, userId = null) {
  const [rows] = await pool.execute(
    `
      SELECT
        q.id,
        q.title,
        q.content,
        q.tags,
        q.cover,
        q.author_id,
        u.username AS author_name,
        q.views,
        q.answer_count,
        q.votes,
        q.is_solved,
        q.created_at,
        q.updated_at,
        ${userId ? `EXISTS(
          SELECT 1 FROM votes v
          WHERE v.user_id = ? AND v.target_type = 'question' AND v.target_id = q.id
        ) AS is_liked` : '0 AS is_liked'}
      FROM questions q
      INNER JOIN users u ON q.author_id = u.id
      WHERE q.id = ?
      LIMIT 1
    `,
    userId ? [userId, questionId] : [questionId]
  );

  return formatQuestionRow(rows[0]);
}

async function incrementQuestionViews(questionId) {
  await pool.execute('UPDATE questions SET views = views + 1 WHERE id = ?', [questionId]);
}

async function updateQuestion(questionId, payload) {
  const fields = [];
  const values = [];

  if (payload.title !== undefined) {
    fields.push('title = ?');
    values.push(payload.title);
  }

  if (payload.content !== undefined) {
    fields.push('content = ?');
    values.push(payload.content);
  }

  if (payload.tags !== undefined) {
    fields.push('tags = ?');
    values.push(JSON.stringify(payload.tags));
  }

  if (payload.cover !== undefined) {
    fields.push('cover = ?');
    values.push(payload.cover || null);
  }

  if (fields.length === 0) {
    return false;
  }

  values.push(questionId);
  await pool.execute(`UPDATE questions SET ${fields.join(', ')} WHERE id = ?`, values);

  return true;
}

async function deleteQuestion(questionId) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await connection.execute(
      `
        DELETE v
        FROM votes v
        INNER JOIN answers a ON v.target_type = 'answer' AND v.target_id = a.id
        WHERE a.question_id = ?
      `,
      [questionId]
    );
    await connection.execute(
      'DELETE FROM votes WHERE target_type = ? AND target_id = ?',
      ['question', questionId]
    );
    const [result] = await connection.execute('DELETE FROM questions WHERE id = ?', [questionId]);

    await connection.commit();
    return result.affectedRows > 0;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function listQuestions(params) {
  const {
    page = 1,
    pageSize = 10,
    keyword,
    tag,
    status = 'all',
    sortBy = 'latest',
  } = params;

  const conditions = [];
  const values = [];

  if (keyword) {
    conditions.push('(q.title LIKE ? OR q.content LIKE ?)');
    values.push(`%${keyword}%`, `%${keyword}%`);
  }

  if (tag) {
    conditions.push('JSON_SEARCH(q.tags, "one", ?) IS NOT NULL');
    values.push(tag);
  }

  if (status === 'solved') {
    conditions.push('q.is_solved = 1');
  } else if (status === 'unsolved') {
    conditions.push('q.is_solved = 0');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  let orderByClause = 'ORDER BY q.created_at DESC';

  if (sortBy === 'hot') {
    orderByClause = 'ORDER BY q.votes DESC, q.views DESC, q.created_at DESC';
  } else if (sortBy === 'unanswered') {
    orderByClause = 'ORDER BY q.answer_count ASC, q.created_at DESC';
  }

  const safePage = Math.max(Number(page) || 1, 1);
  const safePageSize = Math.min(Math.max(Number(pageSize) || 10, 1), 50);
  const offset = (safePage - 1) * safePageSize;
  const listSql = `
    SELECT
      q.id,
      q.title,
      q.content,
      q.tags,
      q.cover,
      q.author_id,
      u.username AS author_name,
      q.views,
      q.answer_count,
      q.votes,
      q.is_solved,
      q.created_at,
      q.updated_at
    FROM questions q
    INNER JOIN users u ON q.author_id = u.id
    ${whereClause}
    ${orderByClause}
    LIMIT ${safePageSize} OFFSET ${offset}
  `;

  const countSql = `
    SELECT COUNT(*) AS total
    FROM questions q
    ${whereClause}
  `;

  const [rows] = await pool.execute(listSql, values);
  const [countRows] = await pool.execute(countSql, values);

  return {
    list: rows.map(formatQuestionRow),
    total: countRows[0].total,
  };
}

module.exports = {
  createQuestion,
  getQuestionById,
  incrementQuestionViews,
  updateQuestion,
  deleteQuestion,
  listQuestions,
};
