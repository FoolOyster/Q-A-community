const { pool } = require('../config/db');

function formatNotificationRow(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    userId: row.user_id,
    actorId: row.actor_id,
    actorName: row.actor_name,
    type: row.type,
    title: row.title,
    content: row.content,
    relatedQuestionId: row.related_question_id,
    relatedAnswerId: row.related_answer_id,
    isRead: Boolean(row.is_read),
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

async function createNotification(executor, notification) {
  const {
    userId,
    actorId = null,
    type,
    title,
    content,
    relatedQuestionId = null,
    relatedAnswerId = null,
  } = notification;

  const [result] = await executor.execute(
    `
      INSERT INTO notifications (
        user_id,
        actor_id,
        type,
        title,
        content,
        related_question_id,
        related_answer_id
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [userId, actorId, type, title, content, relatedQuestionId, relatedAnswerId]
  );

  return result.insertId;
}

async function listNotificationsByUserId(userId, options = {}) {
  const { page = 1, pageSize = 10 } = options;
  const safePage = Math.max(Number(page) || 1, 1);
  const safePageSize = Math.min(Math.max(Number(pageSize) || 10, 1), 20);
  const offset = (safePage - 1) * safePageSize;

  const [rows] = await pool.execute(
    `
      SELECT
        n.id,
        n.user_id,
        n.actor_id,
        actor.username AS actor_name,
        n.type,
        n.title,
        n.content,
        n.related_question_id,
        n.related_answer_id,
        n.is_read,
        n.read_at,
        n.created_at
      FROM notifications n
      LEFT JOIN users actor ON actor.id = n.actor_id
      WHERE n.user_id = ?
      ORDER BY n.created_at DESC, n.id DESC
      LIMIT ${safePageSize} OFFSET ${offset}
    `,
    [userId]
  );

  const [countRows] = await pool.execute(
    'SELECT COUNT(*) AS total FROM notifications WHERE user_id = ?',
    [userId]
  );

  return {
    list: rows.map(formatNotificationRow),
    total: Number(countRows[0]?.total || 0),
  };
}

async function countUnreadNotifications(userId) {
  const [rows] = await pool.execute(
    'SELECT COUNT(*) AS unread_count FROM notifications WHERE user_id = ? AND is_read = 0',
    [userId]
  );

  return Number(rows[0]?.unread_count || 0);
}

async function markNotificationAsRead(userId, notificationId) {
  const [result] = await pool.execute(
    `
      UPDATE notifications
      SET is_read = 1,
          read_at = COALESCE(read_at, NOW())
      WHERE id = ? AND user_id = ? AND is_read = 0
    `,
    [notificationId, userId]
  );

  return result.affectedRows > 0;
}

async function markAllNotificationsAsRead(userId) {
  const [result] = await pool.execute(
    `
      UPDATE notifications
      SET is_read = 1,
          read_at = COALESCE(read_at, NOW())
      WHERE user_id = ? AND is_read = 0
    `,
    [userId]
  );

  return result.affectedRows;
}

async function getNotificationById(userId, notificationId) {
  const [rows] = await pool.execute(
    `
      SELECT
        n.id,
        n.user_id,
        n.actor_id,
        actor.username AS actor_name,
        n.type,
        n.title,
        n.content,
        n.related_question_id,
        n.related_answer_id,
        n.is_read,
        n.read_at,
        n.created_at
      FROM notifications n
      LEFT JOIN users actor ON actor.id = n.actor_id
      WHERE n.id = ? AND n.user_id = ?
      LIMIT 1
    `,
    [notificationId, userId]
  );

  return formatNotificationRow(rows[0]);
}

module.exports = {
  createNotification,
  listNotificationsByUserId,
  countUnreadNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getNotificationById,
};
