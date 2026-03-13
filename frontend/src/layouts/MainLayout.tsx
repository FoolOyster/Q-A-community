import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import './layout.css'

const navItems = [
  { to: '/', label: '首页' },
  { to: '/questions/ask', label: '写问题' },
  { to: '/profile', label: '个人中心' },
]

export function MainLayout() {
  const { isAuthenticated, user, logout } = useAuth()

  return (
    <div className="app-shell">
      <div className="app-shell__glow app-shell__glow--left" aria-hidden="true" />
      <div className="app-shell__glow app-shell__glow--right" aria-hidden="true" />
      <header className="app-header">
        <div className="app-header__content">
          <div className="app-brand">
            <Link className="app-logo" to="/">
              问答社区
            </Link>
            <span className="app-brand__badge">Knowledge Hub</span>
          </div>
          <nav className="app-nav">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => (isActive ? 'app-nav__link is-active' : 'app-nav__link')}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="app-actions">
            {isAuthenticated ? (
              <>
                <span className="app-user">你好，{user?.username}</span>
                <button className="app-action app-action--ghost" type="button" onClick={logout}>
                  退出登录
                </button>
              </>
            ) : (
              <>
                <Link className="app-action app-action--ghost" to="/login">
                  登录
                </Link>
                <Link className="app-action" to="/register">
                  注册
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
