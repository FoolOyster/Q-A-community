import { memo } from 'react'
import { Link } from 'react-router-dom'
import type { AnswerItem } from '../types/question'
import './answer-card.css'

interface AnswerCardProps {
  answer: AnswerItem
}

function getPlainTextExcerpt(markdown: string) {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/[#>*_~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180)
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

function AnswerCardComponent({ answer }: AnswerCardProps) {
  const excerpt = getPlainTextExcerpt(answer.content)

  return (
    <Link className="answer-card" to={`/questions/${answer.questionId}`}>
      <div className="answer-card__header">
        <div className="answer-card__meta">
          <span className={answer.isAccepted ? 'answer-card__status is-accepted' : 'answer-card__status'}>
            {answer.isAccepted ? '已采纳' : '普通回答'}
          </span>
          <span>{answer.authorName}</span>
          <span>{formatDate(answer.createdAt)}</span>
        </div>
        <span className="answer-card__votes">{answer.voteCount} 点赞</span>
      </div>

      {answer.questionTitle ? <h3 className="answer-card__title">{answer.questionTitle}</h3> : null}
      <p className="answer-card__excerpt">{excerpt || '暂无回答摘要。'}</p>
    </Link>
  )
}

export const AnswerCard = memo(AnswerCardComponent)
