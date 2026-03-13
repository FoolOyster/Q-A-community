import { Link } from 'react-router-dom'
import './page.css'

export function NotFoundPage() {
  return (
    <section className="page-card">
      <h1 className="page-title">404</h1>
      <p className="page-desc">页面不存在，可能是地址输入错误，或者页面还没实现。</p>
      <ul className="page-list">
        <li>
          <Link to="/">返回首页</Link>
        </li>
      </ul>
    </section>
  )
}
