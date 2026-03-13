import { Link } from 'react-router-dom'
import type { QuestionItem } from '../types/question'
import './question-card.css'

interface QuestionCardProps {
  question: QuestionItem
}

function formatDate(dateString: string) {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) {
    return dateString
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function QuestionCard({ question }: QuestionCardProps) {
  return (
    <Link className="question-card" to={`/questions/${question.id}`}>
      <div className="question-card__cover">
        {question.cover ? (
          <img src={question.cover} alt={question.title} />
        ) : (
          <div className="question-card__placeholder">暂无封面</div>
        )}
      </div>

      <div className="question-card__content">
        <div className="question-card__meta">
          <span className={question.isSolved ? 'question-card__status is-solved' : 'question-card__status'}>
            {question.isSolved ? '已解决' : '待解决'}
          </span>
          <span>{question.authorName}</span>
          <span>{formatDate(question.createdAt)}</span>
        </div>

        <h2 className="question-card__title">{question.title}</h2>

        <div className="question-card__tags">
          {question.tags.length > 0 ? (
            question.tags.map((tag) => (
              <span key={tag} className="question-card__tag">
                {tag}
              </span>
            ))
          ) : (
            <span className="question-card__tag">未分类</span>
          )}
        </div>
      </div>
    </Link>
  )
}
