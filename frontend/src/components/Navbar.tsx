import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './Navbar.css';

function Navbar() {
  const { isAuthenticated, user, logout, unreadNotificationCount } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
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
        {isAuthenticated && (
          <Link to="/questions/ask" className="navbar-link">
            写问题
          </Link>
        )}
      </div>

      <div className="navbar-right">
        {isAuthenticated ? (
          <>
            <Link to="/notifications" className="navbar-notification-link">
              <span>通知</span>
              {unreadNotificationCount > 0 && (
                <span className="navbar-notification-badge">
                  {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                </span>
              )}
            </Link>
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
