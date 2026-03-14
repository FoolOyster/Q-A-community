const {
  listNotificationsByUserId,
  countUnreadNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getNotificationById,
} = require('../models/notificationModel');

async function listMyNotificationsHandler(req, res, next) {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 10, 1), 20);
    const result = await listNotificationsByUserId(req.user.userId, { page, pageSize });

    return res.json({
      success: true,
      data: {
        list: result.list,
        pagination: {
          page,
          pageSize,
          total: result.total,
        },
      },
      message: '获取通知列表成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function getUnreadCountHandler(req, res, next) {
  try {
    const unreadCount = await countUnreadNotifications(req.user.userId);

    return res.json({
      success: true,
      data: {
        unreadCount,
      },
      message: '获取未读通知数成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function markNotificationAsReadHandler(req, res, next) {
  try {
    const notificationId = Number(req.params.id);

    if (!notificationId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: '通知 ID 不合法',
      });
    }

    const notification = await getNotificationById(req.user.userId, notificationId);

    if (!notification) {
      return res.status(404).json({
        success: false,
        data: null,
        message: '通知不存在',
      });
    }

    await markNotificationAsRead(req.user.userId, notificationId);

    return res.json({
      success: true,
      data: {
        id: notificationId,
        isRead: true,
      },
      message: '通知已标记为已读',
    });
  } catch (error) {
    return next(error);
  }
}

async function markAllNotificationsAsReadHandler(req, res, next) {
  try {
    const affectedCount = await markAllNotificationsAsRead(req.user.userId);

    return res.json({
      success: true,
      data: {
        affectedCount,
      },
      message: '全部通知已标记为已读',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listMyNotificationsHandler,
  getUnreadCountHandler,
  markNotificationAsReadHandler,
  markAllNotificationsAsReadHandler,
};
