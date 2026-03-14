const { pool } = require('../config/db');
const { POINT_RULES } = require('../config/points');
const { adjustUserPoints } = require('./userModel');
const { createNotification } = require('./notificationModel');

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
    commentCount: Number(row.comment_count || 0),
    isAccepted: Boolean(row.is_accepted),
    isLiked: Boolean(row.is_liked),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getAnswerRemovedPoints(answer) {
  let points = -POINT_RULES.CREATE_ANSWER;
  points -= Number(answer.eligibleLikeCount || 0) * POINT_RULES.LIKE_ANSWER;

  if (answer.isAccepted && answer.receivedAcceptPoints !== false) {
    points -= POINT_RULES.ACCEPT_ANSWER;
  }

  return points;
}

async function syncQuestionSolvedStatus(connection, questionId) {
  const [acceptedRows] = await connection.execute(
    `
      SELECT COUNT(*) AS acceptedCount
      FROM answers
      WHERE question_id = ? AND is_accepted = 1
    `,
    [questionId]
  );

  const acceptedCount = acceptedRows[0]?.acceptedCount || 0;

  await connection.execute('UPDATE questions SET is_solved = ? WHERE id = ?', [
    acceptedCount > 0 ? 1 : 0,
    questionId,
  ]);
}

async function createAnswer(answer) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [questionRows] = await connection.execute(
      `
        SELECT id, title, author_id
        FROM questions
        WHERE id = ?
        LIMIT 1
      `,
      [answer.questionId]
    );
    const question = questionRows[0];

    if (!question) {
      await connection.rollback();
      return null;
    }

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
    if (Number(question.author_id) !== Number(answer.authorId)) {
      await adjustUserPoints(connection, answer.authorId, POINT_RULES.CREATE_ANSWER);
    }

    if (Number(question.author_id) !== Number(answer.authorId)) {
      await createNotification(connection, {
        userId: question.author_id,
        actorId: answer.authorId,
        type: 'new_answer',
        title: '你的问题有了新回答',
        content: `${answer.authorName} 回答了你的问题《${question.title}》`,
        relatedQuestionId: question.id,
        relatedAnswerId: result.insertId,
      });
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

async function listAnswersByQuestionId(questionId, options = {}) {
  const {
    sortBy = 'latest',
    sortDirection = 'desc',
    page = 1,
    pageSize = 10,
    userId = null,
  } = options;

  const normalizedDirection = sortDirection === 'asc' ? 'ASC' : 'DESC';
  let orderByClause = `ORDER BY a.created_at ${normalizedDirection}, a.id ${normalizedDirection}`;

  if (sortBy === 'hot') {
    orderByClause = 'ORDER BY a.votes DESC, a.created_at DESC, a.id DESC';
  } else if (sortBy === 'acceptedFirst') {
    // 已采纳回答优先，同组内再按热度和时间排序，避免高赞回答被淹没。
    orderByClause = 'ORDER BY a.is_accepted DESC, a.votes DESC, a.created_at DESC, a.id DESC';
  }

  const safePage = Math.max(Number(page) || 1, 1);
  const safePageSize = Math.min(Math.max(Number(pageSize) || 10, 1), 50);
  const offset = (safePage - 1) * safePageSize;

  const [rows] = await pool.execute(
    `
      SELECT
        a.id,
        a.question_id,
        a.content,
        a.author_id,
        u.username AS author_name,
        a.votes,
        a.comment_count,
        a.is_accepted,
        a.created_at,
        a.updated_at,
        ${userId ? `EXISTS(
          SELECT 1 FROM votes v
          WHERE v.user_id = ? AND v.target_type = 'answer' AND v.target_id = a.id
        ) AS is_liked` : '0 AS is_liked'}
      FROM answers a
      INNER JOIN users u ON a.author_id = u.id
      WHERE a.question_id = ?
      ${orderByClause}
      LIMIT ${safePageSize} OFFSET ${offset}
    `,
    userId ? [userId, questionId] : [questionId]
  );

  const [countRows] = await pool.execute(
    `
      SELECT COUNT(*) AS total
      FROM answers
      WHERE question_id = ?
    `,
    [questionId]
  );

  return {
    list: rows.map(formatAnswerRow),
    total: countRows[0].total,
  };
}

async function getAnswerById(answerId, userId = null) {
  const [rows] = await pool.execute(
    `
      SELECT
        a.id,
        a.question_id,
        a.content,
        a.author_id,
        u.username AS author_name,
        a.votes,
        a.comment_count,
        a.is_accepted,
        a.created_at,
        a.updated_at,
        ${userId ? `EXISTS(
          SELECT 1 FROM votes v
          WHERE v.user_id = ? AND v.target_type = 'answer' AND v.target_id = a.id
        ) AS is_liked` : '0 AS is_liked'}
      FROM answers a
      INNER JOIN users u ON a.author_id = u.id
      WHERE a.id = ?
      LIMIT 1
    `,
    userId ? [userId, answerId] : [answerId]
  );

  return formatAnswerRow(rows[0]);
}

async function acceptAnswer(answerId) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [answerRows] = await connection.execute(
      `
        SELECT
          a.id,
          a.question_id,
          a.author_id,
          a.is_accepted,
          q.author_id AS question_author_id
        FROM answers a
        INNER JOIN questions q ON q.id = a.question_id
        WHERE a.id = ?
        LIMIT 1
      `,
      [answerId]
    );

    const answer = answerRows[0];

    if (!answer) {
      await connection.rollback();
      return false;
    }

    await connection.execute('UPDATE answers SET is_accepted = 1 WHERE id = ?', [answerId]);
    await connection.execute('UPDATE questions SET is_solved = 1 WHERE id = ?', [answer.question_id]);
    if (
      Number(answer.is_accepted) === 0 &&
      Number(answer.author_id) !== Number(answer.question_author_id)
    ) {
      await adjustUserPoints(connection, answer.author_id, POINT_RULES.ACCEPT_ANSWER);
    }

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function unacceptAnswer(answerId) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [answerRows] = await connection.execute(
      `
        SELECT
          a.id,
          a.question_id,
          a.author_id,
          a.is_accepted,
          q.author_id AS question_author_id
        FROM answers a
        INNER JOIN questions q ON q.id = a.question_id
        WHERE a.id = ?
        LIMIT 1
      `,
      [answerId]
    );

    const answer = answerRows[0];

    if (!answer) {
      await connection.rollback();
      return false;
    }

    await connection.execute('UPDATE answers SET is_accepted = 0 WHERE id = ?', [answerId]);
    if (
      Number(answer.is_accepted) === 1 &&
      Number(answer.author_id) !== Number(answer.question_author_id)
    ) {
      await adjustUserPoints(connection, answer.author_id, -POINT_RULES.ACCEPT_ANSWER);
    }
    await syncQuestionSolvedStatus(connection, answer.question_id);

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function deleteAnswer(answer) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [metaRows] = await connection.execute(
      `
        SELECT
          a.author_id,
          q.author_id AS question_author_id,
          (
            SELECT COUNT(*)
            FROM votes v
            WHERE v.target_type = 'answer'
              AND v.target_id = a.id
              AND v.user_id <> a.author_id
          ) AS eligible_like_count
        FROM answers a
        INNER JOIN questions q ON q.id = a.question_id
        WHERE a.id = ?
        LIMIT 1
      `,
      [answer.id]
    );
    const answerMeta = metaRows[0];

    await connection.execute(
      'DELETE FROM votes WHERE target_type = ? AND target_id = ?',
      ['answer', answer.id]
    );

    const [result] = await connection.execute('DELETE FROM answers WHERE id = ?', [answer.id]);

    if (result.affectedRows > 0) {
      // 删除回答时回退回答发布、回答获赞以及被采纳获得的积分。
      await adjustUserPoints(
        connection,
        answer.authorId,
        getAnswerRemovedPoints({
          ...answer,
          eligibleLikeCount: Number(answerMeta?.eligible_like_count || 0),
          receivedAcceptPoints:
            Number(answer.authorId) !== Number(answerMeta?.question_author_id || 0),
        })
      );
      await connection.execute(
        'UPDATE questions SET answer_count = IF(answer_count > 0, answer_count - 1, 0) WHERE id = ?',
        [answer.questionId]
      );
      await syncQuestionSolvedStatus(connection, answer.questionId);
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
  acceptAnswer,
  unacceptAnswer,
  deleteAnswer,
};
