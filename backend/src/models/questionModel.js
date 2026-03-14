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

// 按用户聚合积分变化，避免同一事务内重复更新同一用户积分。
function accumulatePointDelta(pointDeltaMap, userId, delta) {
  if (!userId || !delta) {
    return;
  }

  const currentDelta = pointDeltaMap.get(userId) || 0;
  pointDeltaMap.set(userId, currentDelta + delta);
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
  const sql = `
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
  `;

  const params = userId ? [userId, questionId] : [questionId];
  const [rows] = await pool.execute(sql, params);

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

    const [questionRows] = await connection.execute(
      `
        SELECT
          q.author_id,
          (
            SELECT COUNT(*)
            FROM votes v
            WHERE v.target_type = 'question'
              AND v.target_id = q.id
              AND v.user_id <> q.author_id
          ) AS eligible_like_count
        FROM questions q
        WHERE q.id = ?
        LIMIT 1
      `,
      [questionId]
    );
    const question = questionRows[0];

    if (!question) {
      await connection.rollback();
      return false;
    }

    const [answerRows] = await connection.execute(
      `
        SELECT
          a.author_id,
          a.is_accepted,
          (
            SELECT COUNT(*)
            FROM votes v
            WHERE v.target_type = 'answer'
              AND v.target_id = a.id
              AND v.user_id <> a.author_id
          ) AS eligible_like_count
        FROM answers a
        WHERE a.question_id = ?
      `,
      [questionId]
    );

    const pointDeltaMap = new Map();

    // 删除问题时返还提问消耗，并回退该问题累计收到的点赞积分。
    accumulatePointDelta(pointDeltaMap, question.author_id, -POINT_RULES.CREATE_QUESTION);
    accumulatePointDelta(
      pointDeltaMap,
      question.author_id,
      -Number(question.eligible_like_count || 0) * POINT_RULES.LIKE_QUESTION
    );

    // 级联删除回答时，同时回退回答发布、回答获赞和回答被采纳对应的积分。
    for (const answer of answerRows) {
      if (Number(answer.author_id) !== Number(question.author_id)) {
        accumulatePointDelta(pointDeltaMap, answer.author_id, -POINT_RULES.CREATE_ANSWER);
      }
      accumulatePointDelta(
        pointDeltaMap,
        answer.author_id,
        -Number(answer.eligible_like_count || 0) * POINT_RULES.LIKE_ANSWER
      );

      if (
        Number(answer.is_accepted) === 1 &&
        Number(answer.author_id) !== Number(question.author_id)
      ) {
        accumulatePointDelta(pointDeltaMap, answer.author_id, -POINT_RULES.ACCEPT_ANSWER);
      }
    }

    for (const [userId, delta] of pointDeltaMap.entries()) {
      await adjustUserPoints(connection, userId, delta);
    }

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
    // 待回答场景优先展示未解决问题，随后按发布时间倒序。
    orderByClause = 'ORDER BY q.is_solved ASC, q.created_at DESC';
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
