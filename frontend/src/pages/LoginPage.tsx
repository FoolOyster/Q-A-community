import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import './page.css'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const redirectTo = (location.state as { redirectTo?: string } | null)?.redirectTo || '/profile'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await login({
        username: username.trim(),
        password,
      })
      navigate(redirectTo, { replace: true })
    } catch (submitError) {
      if (submitError instanceof Error) {
        setError(submitError.message)
      } else {
        setError('登录失败，请稍后重试')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="placeholder-page">
      <span className="home-page__eyebrow">欢迎回来</span>
      <h1 className="page-title">登录</h1>
      <p className="page-desc">登录后即可发布问题、进入个人中心和参与互动。</p>

      <form className="auth-form" onSubmit={handleSubmit}>
        {error ? <div className="auth-form__error">{error}</div> : null}

        <div className="auth-form__group">
          <label className="auth-form__label" htmlFor="username">
            用户名
          </label>
          <input
            id="username"
            className="auth-form__input"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="请输入用户名"
            autoComplete="username"
            required
          />
        </div>

        <div className="auth-form__group">
          <label className="auth-form__label" htmlFor="password">
            密码
          </label>
          <input
            id="password"
            className="auth-form__input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="请输入密码"
            autoComplete="current-password"
            required
          />
        </div>

        <button className="auth-form__button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? '登录中...' : '登录'}
        </button>
      </form>

      <p className="auth-form__footer">
        还没有账号？<Link to="/register">去注册</Link>
      </p>
    </section>
  )
}
