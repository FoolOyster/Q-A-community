import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import type { NotificationItem } from '../types';
import './NotificationsPage.css';

const PAGE_SIZE = 10;

function NotificationsPage() {
  const navigate = useNavigate();
  const { isAuthenticated, refreshUnreadNotificationCount, setUnreadNotificationCount } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  const loadNotifications = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await notificationApi.getNotifications({
        page,
        pageSize: PAGE_SIZE,
      });
      setNotifications(response.data.data.list);
      setTotal(response.data.data.pagination.total);
    } catch (err: any) {
      setError(err.response?.data?.message || '加载通知失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    loadNotifications();
  }, [isAuthenticated, page]);

  const handleMarkAsRead = async (notificationId: number) => {
    try {
      await notificationApi.markAsRead(notificationId);
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId
            ? {
                ...notification,
                isRead: true,
              }
            : notification
        )
      );
      setUnreadNotificationCount((current) => Math.max(current - 1, 0));
    } catch (err: any) {
      console.error('标记通知已读失败:', err);
    }
  };

  const handleOpenNotification = async (notification: NotificationItem) => {
    if (!notification.isRead) {
      await handleMarkAsRead(notification.id);
    }

    if (notification.relatedQuestionId) {
      navigate(`/questions/${notification.relatedQuestionId}`);
    }
  };

  const handleMarkAllAsRead = async () => {
    setMarkingAll(true);

    try {
      await notificationApi.markAllAsRead();
      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          isRead: true,
        }))
      );
      setUnreadNotificationCount(0);
      await refreshUnreadNotificationCount();
    } catch (err: any) {
      setError(err.response?.data?.message || '全部已读失败');
    } finally {
      setMarkingAll(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return <div className="loading-state">加载中...</div>;
  }

  return (
    <div className="notifications-container">
      <div className="notifications-header">
        <div>
          <h1 className="notifications-title">通知中心</h1>
          <p className="notifications-subtitle">查看问题的新回答提醒</p>
        </div>
        <button
          type="button"
          className="notifications-read-all-button"
          onClick={handleMarkAllAsRead}
          disabled={markingAll || notifications.every((item) => item.isRead)}
        >
          {markingAll ? '处理中...' : '全部已读'}
        </button>
      </div>

      {error && <div className="error-state">{error}</div>}

      {notifications.length === 0 ? (
        <div className="empty-state">暂无通知</div>
      ) : (
        <div className="notifications-list">
          {notifications.map((notification) => (
            <button
              key={notification.id}
              type="button"
              className={`notification-card ${notification.isRead ? 'read' : 'unread'}`}
              onClick={() => handleOpenNotification(notification)}
            >
              <div className="notification-card-header">
                <h2 className="notification-card-title">{notification.title}</h2>
                <span className="notification-card-time">{formatDate(notification.createdAt)}</span>
              </div>
              <p className="notification-card-content">{notification.content}</p>
              {!notification.isRead && <span className="notification-card-badge">未读</span>}
            </button>
          ))}
        </div>
      )}

      {total > PAGE_SIZE && (
        <div className="notifications-pagination">
          <button
            type="button"
            className="notifications-page-button"
            onClick={() => setPage((current) => Math.max(current - 1, 1))}
            disabled={page === 1}
          >
            上一页
          </button>
          <span className="notifications-page-info">
            第 {page} / {totalPages} 页
          </span>
          <button
            type="button"
            className="notifications-page-button"
            onClick={() => setPage((current) => Math.min(current + 1, totalPages))}
            disabled={page === totalPages}
          >
            下一页
          </button>
        </div>
      )}
    </div>
  );
}

export default NotificationsPage;
