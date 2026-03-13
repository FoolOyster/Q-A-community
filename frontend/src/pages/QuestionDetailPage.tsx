import { useParams } from 'react-router-dom'
import './page.css'

export function QuestionDetailPage() {
  const { questionId } = useParams()

  return (
    <section className="page-card">
      <h1 className="page-title">问题详情</h1>
      <p className="page-desc">当前查看的问题 ID：{questionId}</p>
    </section>
  )
}
