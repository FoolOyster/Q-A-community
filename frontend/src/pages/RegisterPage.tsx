import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import './page.css'

export function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('两次输入的密码不一致')
      return
    }

    setIsSubmitting(true)

    try {
      await register({
        username: username.trim(),
        email: email.trim(),
        password,
      })
      navigate('/profile', { replace: true })
    } catch (submitError) {
      if (submitError instanceof Error) {
        setError(submitError.message)
      } else {
        setError('注册失败，请稍后重试')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="placeholder-page">
      <span className="home-page__eyebrow">加入社区</span>
      <h1 className="page-title">注册</h1>
      <p className="page-desc">创建账号后即可提问、回答和查看个人中心。</p>

      <form className="auth-form" onSubmit={handleSubmit}>
        {error ? <div className="auth-form__error">{error}</div> : null}

        <div className="auth-form__group">
          <label className="auth-form__label" htmlFor="register-username">
            用户名
          </label>
          <input
            id="register-username"
            className="auth-form__input"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="请输入用户名"
            autoComplete="username"
            required
          />
        </div>

        <div className="auth-form__group">
          <label className="auth-form__label" htmlFor="email">
            邮箱
          </label>
          <input
            id="email"
            className="auth-form__input"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="请输入邮箱"
            autoComplete="email"
            required
          />
        </div>

        <div className="auth-form__group">
          <label className="auth-form__label" htmlFor="register-password">
            密码
          </label>
          <input
            id="register-password"
            className="auth-form__input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="请输入密码"
            autoComplete="new-password"
            required
          />
        </div>

        <div className="auth-form__group">
          <label className="auth-form__label" htmlFor="confirm-password">
            确认密码
          </label>
          <input
            id="confirm-password"
            className="auth-form__input"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="请再次输入密码"
            autoComplete="new-password"
            required
          />
        </div>

        <button className="auth-form__button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? '注册中...' : '注册'}
        </button>
      </form>

      <p className="auth-form__footer">
        已有账号？<Link to="/login">去登录</Link>
      </p>
    </section>
  )
}
