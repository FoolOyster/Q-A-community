import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MarkdownContent } from '../components/MarkdownContent'
import { http } from '../lib/http'
import { useAuth } from '../hooks/useAuth'
import type { AuthResponse } from '../types/auth'
import type { AnswerItem, AnswerListData, QuestionItem } from '../types/question'
import './page.css'
import 'highlight.js/styles/github-dark.css'

const ANSWER_PAGE_SIZE = 10

function getErrorMessage(error: unknown) {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof error.response === 'object' &&
    error.response !== null &&
    'data' in error.response &&
    typeof error.response.data === 'object' &&
    error.response.data !== null &&
    'message' in error.response.data &&
    typeof error.response.data.message === 'string'
  ) {
    return error.response.data.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return '请求失败，请稍后重试'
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
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function QuestionDetailPage() {
  const { questionId } = useParams()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const [question, setQuestion] = useState<QuestionItem | null>(null)
  const [answers, setAnswers] = useState<AnswerItem[]>([])
  const [answerPage, setAnswerPage] = useState(1)
  const [answerTotal, setAnswerTotal] = useState(0)
  const [answerContent, setAnswerContent] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isAnswerSubmitting, setIsAnswerSubmitting] = useState(false)
  const [isLikeSubmitting, setIsLikeSubmitting] = useState(false)
  const [actionAnswerId, setActionAnswerId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [answerError, setAnswerError] = useState('')

  const numericQuestionId = Number(questionId)
  const totalAnswerPages = Math.max(Math.ceil(answerTotal / ANSWER_PAGE_SIZE), 1)
  const isOwnQuestion = Boolean(question && user && question.authorId === user.id)

  const answerMetaText = useMemo(() => {
    if (!question) {
      return ''
    }

    return `${question.authorName} · ${formatDate(question.createdAt)} · ${question.views} 次浏览 · ${question.voteCount} 个点赞`
  }, [question])

  const fetchQuestionDetail = useCallback(async () => {
    const response = await http.get<AuthResponse<QuestionItem>>(`/questions/${numericQuestionId}`)
    setQuestion(response.data.data)
  }, [numericQuestionId])

  const fetchAnswers = useCallback(
    async (page = answerPage) => {
      const response = await http.get<AuthResponse<AnswerListData>>(
        `/questions/${numericQuestionId}/answers`,
        {
          params: {
            page,
            pageSize: ANSWER_PAGE_SIZE,
            sortBy: 'acceptedFirst',
          },
        },
      )

      setAnswers(response.data.data.list)
      setAnswerTotal(response.data.data.pagination.total)
    },
    [answerPage, numericQuestionId],
  )

  useEffect(() => {
    if (!numericQuestionId) {
      setError('问题 ID 不合法')
      return
    }

    async function loadPageData() {
      setIsLoading(true)
      setError('')

      try {
        await Promise.all([fetchQuestionDetail(), fetchAnswers(answerPage)])
      } catch (requestError) {
        setError(getErrorMessage(requestError))
      } finally {
        setIsLoading(false)
      }
    }

    void loadPageData()
  }, [answerPage, fetchAnswers, fetchQuestionDetail, numericQuestionId])

  async function handleLikeQuestion() {
    if (!isAuthenticated || !question) {
      navigate('/login', { state: { redirectTo: `/questions/${numericQuestionId}` } })
      return
    }

    setIsLikeSubmitting(true)
    setError('')

    try {
      await http.post(`/questions/${question.id}/like`)
      await fetchQuestionDetail()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setIsLikeSubmitting(false)
    }
  }

  async function handleDeleteQuestion() {
    if (!question) {
      return
    }

    const confirmed = window.confirm('确认删除该问题吗？删除后不可恢复。')

    if (!confirmed) {
      return
    }

    try {
      await http.delete(`/questions/${question.id}`)
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }

  async function handleSubmitAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isAuthenticated) {
      navigate('/login', { state: { redirectTo: `/questions/${numericQuestionId}` } })
      return
    }

    if (!answerContent.trim()) {
      setAnswerError('回答内容不能为空')
      return
    }

    setAnswerError('')
    setIsAnswerSubmitting(true)

    try {
      await http.post(`/questions/${numericQuestionId}/answers`, {
        content: answerContent.trim(),
      })
      setAnswerContent('')
      setAnswerPage(1)
      await Promise.all([fetchQuestionDetail(), fetchAnswers(1)])
    } catch (requestError) {
      setAnswerError(getErrorMessage(requestError))
    } finally {
      setIsAnswerSubmitting(false)
    }
  }

  async function handleToggleAccept(answer: AnswerItem) {
    setActionAnswerId(answer.id)

    try {
      if (answer.isAccepted) {
        await http.delete(`/answers/${answer.id}/accept`)
      } else {
        await http.post(`/answers/${answer.id}/accept`)
      }

      await Promise.all([fetchQuestionDetail(), fetchAnswers(answerPage)])
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setActionAnswerId(null)
    }
  }

  if (isLoading) {
    return (
      <section className="question-detail" aria-hidden="true">
        <article className="page-card">
          <div className="question-detail__skeleton-meta">
            <div className="skeleton skeleton--badge" />
            <div className="skeleton skeleton--badge" />
          </div>
          <div className="skeleton skeleton--title" />
          <div className="question-detail__skeleton-body" style={{ marginTop: '1.5rem' }}>
            <div className="skeleton skeleton--line" style={{ width: '45%' }} />
            <div className="skeleton skeleton--image" />
            <div className="skeleton skeleton--line" style={{ width: '92%' }} />
            <div className="skeleton skeleton--line" style={{ width: '86%' }} />
            <div className="skeleton skeleton--line" style={{ width: '78%' }} />
          </div>
        </article>
        <section className="page-card">
          <div className="skeleton skeleton--line" style={{ width: '10rem', marginBottom: '1rem' }} />
          <div className="skeleton" style={{ minHeight: '12rem', borderRadius: '1rem' }} />
        </section>
        <section className="page-card">
          <div className="question-detail__answers-header">
            <div className="skeleton skeleton--line" style={{ width: '8rem' }} />
            <div className="skeleton skeleton--line" style={{ width: '6rem' }} />
          </div>
          <div className="skeleton-grid">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="question-detail__answer">
                <div className="question-detail__skeleton-meta">
                  <div className="skeleton skeleton--line" style={{ width: '9rem' }} />
                  <div className="skeleton skeleton--badge" />
                </div>
                <div className="question-detail__skeleton-body">
                  <div className="skeleton skeleton--line" style={{ width: '96%' }} />
                  <div className="skeleton skeleton--line" style={{ width: '84%' }} />
                  <div className="skeleton skeleton--line" style={{ width: '74%' }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </section>
    )
  }

  if (error && !question) {
    return <section className="page-card">{error}</section>
  }

  if (!question) {
    return <section className="page-card">问题不存在</section>
  }

  return (
    <section className="question-detail">
      <article className="page-card">
        <div className="question-detail__header">
          <div>
            <div className="question-detail__tags">
              {question.tags.length > 0 ? (
                question.tags.map((tag) => (
                  <span key={tag} className="question-detail__tag">
                    {tag}
                  </span>
                ))
              ) : (
                <span className="question-detail__tag">未分类</span>
              )}
            </div>

            <h1 className="page-title">{question.title}</h1>
            <p className="page-desc">{answerMetaText}</p>
          </div>

          <div className="question-detail__actions">
            <button
              className="question-detail__button"
              type="button"
              onClick={handleLikeQuestion}
              disabled={isLikeSubmitting}
            >
              {isLikeSubmitting ? '点赞中...' : `点赞（${question.voteCount}）`}
            </button>

            {isOwnQuestion ? (
              <>
                <Link className="question-detail__button question-detail__button--ghost" to={`/questions/ask?questionId=${question.id}`}>
                  编辑
                </Link>
                <button
                  className="question-detail__button question-detail__button--danger"
                  type="button"
                  onClick={handleDeleteQuestion}
                >
                  删除
                </button>
              </>
            ) : null}
          </div>
        </div>

        {question.cover ? (
          <div className="question-detail__cover">
            <img src={question.cover} alt={question.title} />
          </div>
        ) : null}

        <MarkdownContent content={question.content} />
      </article>

      <section className="page-card">
        <h2 className="question-detail__section-title">发布回答</h2>

        {isAuthenticated ? (
          <form className="question-detail__answer-form" onSubmit={handleSubmitAnswer}>
            {answerError ? <div className="auth-form__error">{answerError}</div> : null}
            <textarea
              className="question-detail__textarea"
              value={answerContent}
              onChange={(event) => setAnswerContent(event.target.value)}
              placeholder="输入你的回答，支持 Markdown。"
              rows={8}
            />
            <div className="question-detail__answer-actions">
              <button className="question-detail__button" type="submit" disabled={isAnswerSubmitting}>
                {isAnswerSubmitting ? '提交中...' : '提交回答'}
              </button>
            </div>
          </form>
        ) : (
          <div className="question-detail__login-tip">
            请先 <Link to="/login" state={{ redirectTo: `/questions/${question.id}` }}>登录</Link> 后再发布回答。
          </div>
        )}
      </section>

      <section className="page-card">
        <div className="question-detail__answers-header">
          <h2 className="question-detail__section-title">回答列表</h2>
          <span className="page-desc">共 {answerTotal} 条回答</span>
        </div>

        {answers.length === 0 ? (
          <div className="question-detail__login-tip">还没有回答，快来成为第一个回答的人吧。</div>
        ) : (
          <div className="question-detail__answers">
            {answers.map((answer) => (
              <article
                key={answer.id}
                className={answer.isAccepted ? 'question-detail__answer is-accepted' : 'question-detail__answer'}
              >
                <div className="question-detail__answer-meta">
                  <div>
                    <strong>{answer.authorName}</strong>
                    <span> · {formatDate(answer.createdAt)}</span>
                    <span> · {answer.voteCount} 个点赞</span>
                  </div>

                  {answer.isAccepted ? <span className="question-detail__accepted-badge">已采纳</span> : null}
                </div>

                <MarkdownContent content={answer.content} />

                {isOwnQuestion ? (
                  <div className="question-detail__answer-actions">
                    <button
                      className="question-detail__button question-detail__button--ghost"
                      type="button"
                      onClick={() => handleToggleAccept(answer)}
                      disabled={actionAnswerId === answer.id}
                    >
                      {actionAnswerId === answer.id
                        ? '处理中...'
                        : answer.isAccepted
                          ? '取消采纳'
                          : '采纳回答'}
                    </button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}

        <div className="home-page__pagination">
          <button
            className="home-page__page-button"
            type="button"
            onClick={() => setAnswerPage((prev) => Math.max(prev - 1, 1))}
            disabled={answerPage === 1}
          >
            上一页
          </button>
          <span className="home-page__page-info">
            第 {answerPage} / {totalAnswerPages} 页，共 {answerTotal} 条
          </span>
          <button
            className="home-page__page-button"
            type="button"
            onClick={() => setAnswerPage((prev) => Math.min(prev + 1, totalAnswerPages))}
            disabled={answerPage >= totalAnswerPages}
          >
            下一页
          </button>
        </div>
      </section>
    </section>
  )
}
