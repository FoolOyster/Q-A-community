import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { notificationApi } from '../services/api';
import type { NotificationItem } from '../types';
import './Navbar.css';

function Navbar() {
  const { isAuthenticated, user, logout, unreadNotificationCount, setUnreadNotificationCount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notificationRef = useRef<HTMLDivElement | null>(null);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewNotifications, setPreviewNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!isNotificationOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isNotificationOpen]);

  useEffect(() => {
    setIsNotificationOpen(false);
  }, [location.pathname]);

  const loadNotificationPreview = async () => {
    setPreviewLoading(true);

    try {
      const response = await notificationApi.getNotifications({
        page: 1,
        pageSize: 5,
      });
      setPreviewNotifications(response.data.data.list);
    } catch (error) {
      console.error('加载通知预览失败:', error);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleToggleNotifications = async () => {
    const nextOpen = !isNotificationOpen;
    setIsNotificationOpen(nextOpen);

    if (nextOpen) {
      await loadNotificationPreview();
    }
  };

  const handleOpenNotification = async (notification: NotificationItem) => {
    try {
      if (!notification.isRead) {
        await notificationApi.markAsRead(notification.id);
        setPreviewNotifications((current) =>
          current.map((item) =>
            item.id === notification.id
              ? {
                  ...item,
                  isRead: true,
                }
              : item
          )
        );
        setUnreadNotificationCount((current) => Math.max(current - 1, 0));
      }
    } catch (error) {
      console.error('标记通知已读失败:', error);
    }

    setIsNotificationOpen(false);

    if (notification.relatedQuestionId) {
      navigate(`/questions/${notification.relatedQuestionId}`);
      return;
    }

    navigate('/notifications');
  };

  const formatNotificationTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <Link to="/" className="navbar-logo">
          问答社区
        </Link>
        <Link to="/" className="navbar-link">
          首页
        </Link>
        <Link to="/rankings" className="navbar-link">
          排行榜
        </Link>
        {isAuthenticated && (
          <Link to="/questions/ask" className="navbar-link">
            写问题
          </Link>
        )}
      </div>

      <div className="navbar-right">
        {isAuthenticated ? (
          <>
            <div className="navbar-notification-wrapper" ref={notificationRef}>
              <button
                type="button"
                className={`navbar-notification-link ${isNotificationOpen ? 'active' : ''}`}
                onClick={handleToggleNotifications}
              >
                <span>通知</span>
                {unreadNotificationCount > 0 && (
                  <span className="navbar-notification-badge">
                    {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {isNotificationOpen && (
                <div className="navbar-notification-dropdown">
                  <div className="navbar-notification-dropdown-header">
                    <span className="navbar-notification-dropdown-title">最近通知</span>
                    <Link
                      to="/notifications"
                      className="navbar-notification-view-all"
                      onClick={() => setIsNotificationOpen(false)}
                    >
                      查看全部
                    </Link>
                  </div>

                  {previewLoading ? (
                    <div className="navbar-notification-empty">加载中...</div>
                  ) : previewNotifications.length === 0 ? (
                    <div className="navbar-notification-empty">暂无通知</div>
                  ) : (
                    <div className="navbar-notification-list">
                      {previewNotifications.map((notification) => (
                        <button
                          key={notification.id}
                          type="button"
                          className={`navbar-notification-item ${notification.isRead ? 'read' : 'unread'}`}
                          onClick={() => handleOpenNotification(notification)}
                        >
                          <div className="navbar-notification-item-header">
                            <span className="navbar-notification-item-title">{notification.title}</span>
                            <span className="navbar-notification-item-time">
                              {formatNotificationTime(notification.createdAt)}
                            </span>
                          </div>
                          <p className="navbar-notification-item-content">{notification.content}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <Link to="/profile" className="navbar-user">
              {user?.username} ({user?.points} 积分)
            </Link>
            <button onClick={handleLogout} className="navbar-logout-button">
              退出
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="navbar-link">
              登录
            </Link>
            <Link to="/register" className="navbar-register-button">
              注册
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
