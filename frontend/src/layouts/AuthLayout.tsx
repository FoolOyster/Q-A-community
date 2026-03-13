import { Link, Outlet } from 'react-router-dom'
import './layout.css'

export function AuthLayout() {
  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-card__shine" aria-hidden="true" />
        <Link className="auth-back" to="/">
          ← 返回首页
        </Link>
        <Outlet />
      </div>
    </div>
  )
}
