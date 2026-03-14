const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const {
  listMyNotificationsHandler,
  getUnreadCountHandler,
  markNotificationAsReadHandler,
  markAllNotificationsAsReadHandler,
} = require('../controllers/notificationController');

const router = express.Router();

router.get('/me/notifications', authMiddleware, listMyNotificationsHandler);
router.get('/me/notifications/unread-count', authMiddleware, getUnreadCountHandler);
router.post('/me/notifications/read-all', authMiddleware, markAllNotificationsAsReadHandler);
router.post('/notifications/:id/read', authMiddleware, markNotificationAsReadHandler);

module.exports = router;
