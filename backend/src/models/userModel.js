const { pool } = require('../config/db');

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
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function formatAnswerRow(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    questionId: row.question_id,
    questionTitle: row.question_title,
    content: row.content,
    authorId: row.author_id,
    authorName: row.author_name,
    voteCount: row.votes,
    commentCount: Number(row.comment_count || 0),
    isAccepted: Boolean(row.is_accepted),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function findUserByUsername(username) {
  const [rows] = await pool.execute(
    'SELECT id, username, email, password, avatar, points, created_at FROM users WHERE username = ? LIMIT 1',
    [username]
  );

  return rows[0] || null;
}

async function findUserByEmail(email) {
  const [rows] = await pool.execute(
    'SELECT id, username, email, password, avatar, points, created_at FROM users WHERE email = ? LIMIT 1',
    [email]
  );

  return rows[0] || null;
}

async function createUser(user) {
  const { username, email, password } = user;

  const [result] = await pool.execute(
    'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
    [username, email, password]
  );

  return result.insertId;
}

async function findUserById(userId) {
  const [rows] = await pool.execute(
    'SELECT id, username, email, avatar, points, created_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  return rows[0] || null;
}

async function getUserProfileOverview(userId) {
  const [rows] = await pool.execute(
    `
      SELECT
        u.id,
        u.username,
        u.email,
        u.avatar,
        u.points,
        u.created_at,
        COALESCE(qs.question_count, 0) AS question_count,
        COALESCE(qs.question_like_count, 0) AS question_like_count,
        COALESCE(qs.question_view_count, 0) AS question_view_count,
        COALESCE(ans.answer_count, 0) AS answer_count,
        COALESCE(ans.answer_like_count, 0) AS answer_like_count,
        COALESCE(ans.accepted_answer_count, 0) AS accepted_answer_count
      FROM users u
      LEFT JOIN (
        SELECT
          author_id,
          COUNT(*) AS question_count,
          COALESCE(SUM(votes), 0) AS question_like_count,
          COALESCE(SUM(views), 0) AS question_view_count
        FROM questions
        WHERE author_id = ?
        GROUP BY author_id
      ) qs ON qs.author_id = u.id
      LEFT JOIN (
        SELECT
          author_id,
          COUNT(*) AS answer_count,
          COALESCE(SUM(votes), 0) AS answer_like_count,
          COALESCE(SUM(CASE WHEN is_accepted = 1 THEN 1 ELSE 0 END), 0) AS accepted_answer_count
        FROM answers
        WHERE author_id = ?
        GROUP BY author_id
      ) ans ON ans.author_id = u.id
      WHERE u.id = ?
      LIMIT 1
    `,
    [userId, userId, userId]
  );

  const row = rows[0];

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    username: row.username,
    email: row.email,
    avatar: row.avatar,
    points: row.points,
    createdAt: row.created_at,
    stats: {
      questionCount: row.question_count,
      answerCount: row.answer_count,
      questionLikeCount: Number(row.question_like_count),
      answerLikeCount: Number(row.answer_like_count),
      totalLikeCount: Number(row.question_like_count) + Number(row.answer_like_count),
      questionViewCount: Number(row.question_view_count),
      acceptedAnswerCount: row.accepted_answer_count,
    },
  };
}

async function listUserQuestions(userId, options = {}) {
  const { page = 1, pageSize = 10, status = 'all', sortBy = 'latest' } = options;
  const conditions = ['q.author_id = ?'];
  const values = [userId];

  if (status === 'solved') {
    conditions.push('q.is_solved = 1');
  } else if (status === 'unsolved') {
    conditions.push('q.is_solved = 0');
  }

  let orderByClause = 'ORDER BY q.created_at DESC';

  if (sortBy === 'hot') {
    orderByClause = 'ORDER BY q.votes DESC, q.views DESC, q.created_at DESC';
  } else if (sortBy === 'unanswered') {
    orderByClause = 'ORDER BY q.answer_count ASC, q.created_at DESC';
  }

  const safePage = Math.max(Number(page) || 1, 1);
  const safePageSize = Math.min(Math.max(Number(pageSize) || 10, 1), 50);
  const offset = (safePage - 1) * safePageSize;
  const whereClause = `WHERE ${conditions.join(' AND ')}`;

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
        q.updated_at
      FROM questions q
      INNER JOIN users u ON q.author_id = u.id
      ${whereClause}
      ${orderByClause}
      LIMIT ${safePageSize} OFFSET ${offset}
    `,
    values
  );

  const [countRows] = await pool.execute(
    `
      SELECT COUNT(*) AS total
      FROM questions q
      ${whereClause}
    `,
    values
  );

  return {
    list: rows.map(formatQuestionRow),
    total: countRows[0].total,
  };
}

async function listUserAnswers(userId, options = {}) {
  const { page = 1, pageSize = 10, sortBy = 'latest' } = options;

  let orderByClause = 'ORDER BY a.created_at DESC';

  if (sortBy === 'hot') {
    orderByClause = 'ORDER BY a.votes DESC, a.created_at DESC';
  } else if (sortBy === 'acceptedFirst') {
    orderByClause = 'ORDER BY a.is_accepted DESC, a.created_at DESC';
  }

  const safePage = Math.max(Number(page) || 1, 1);
  const safePageSize = Math.min(Math.max(Number(pageSize) || 10, 1), 50);
  const offset = (safePage - 1) * safePageSize;

  const [rows] = await pool.execute(
    `
      SELECT
        a.id,
        a.question_id,
        q.title AS question_title,
        a.content,
        a.author_id,
        u.username AS author_name,
        a.votes,
        a.comment_count,
        a.is_accepted,
        a.created_at,
        a.updated_at
      FROM answers a
      INNER JOIN users u ON a.author_id = u.id
      INNER JOIN questions q ON a.question_id = q.id
      WHERE a.author_id = ?
      ${orderByClause}
      LIMIT ${safePageSize} OFFSET ${offset}
    `,
    [userId]
  );

  const [countRows] = await pool.execute(
    `
      SELECT COUNT(*) AS total
      FROM answers
      WHERE author_id = ?
    `,
    [userId]
  );

  return {
    list: rows.map(formatAnswerRow),
    total: countRows[0].total,
  };
}

async function adjustUserPoints(executor, userId, delta) {
  if (!delta) {
    return;
  }

  await executor.execute('UPDATE users SET points = points + ? WHERE id = ?', [delta, userId]);
  await executor.execute(
    `
      INSERT INTO point_records (user_id, delta)
      VALUES (?, ?)
    `,
    [userId, delta]
  );
}

module.exports = {
  findUserByUsername,
  findUserByEmail,
  createUser,
  findUserById,
  getUserProfileOverview,
  listUserQuestions,
  listUserAnswers,
  adjustUserPoints,
};
