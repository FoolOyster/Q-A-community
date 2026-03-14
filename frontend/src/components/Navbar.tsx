import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav style={{
      backgroundColor: '#2563eb',
      color: 'white',
      padding: '1rem 2rem',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    }}>
      <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
        <Link to="/" style={{ color: 'white', textDecoration: 'none', fontSize: '1.5rem', fontWeight: 'bold' }}>
          问答社区
        </Link>
        <Link to="/" style={{ color: 'white', textDecoration: 'none' }}>
          首页
        </Link>
        {isAuthenticated && (
          <Link to="/questions/ask" style={{ color: 'white', textDecoration: 'none' }}>
            写问题
          </Link>
        )}
      </div>

      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
        {isAuthenticated ? (
          <>
            <Link to="/profile" style={{ color: 'white', textDecoration: 'none' }}>
              {user?.username} ({user?.points} 积分)
            </Link>
            <button
              onClick={handleLogout}
              style={{
                backgroundColor: 'transparent',
                color: 'white',
                border: '1px solid white',
                padding: '0.5rem 1rem',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              退出
            </button>
          </>
        ) : (
          <>
            <Link to="/login" style={{ color: 'white', textDecoration: 'none' }}>
              登录
            </Link>
            <Link
              to="/register"
              style={{
                color: '#2563eb',
                backgroundColor: 'white',
                textDecoration: 'none',
                padding: '0.5rem 1rem',
                borderRadius: '4px'
              }}
            >
              注册
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
