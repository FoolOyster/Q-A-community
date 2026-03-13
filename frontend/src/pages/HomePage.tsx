import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { QuestionCard } from '../components/QuestionCard'
import { http } from '../lib/http'
import type { AuthResponse } from '../types/auth'
import type { QuestionItem, QuestionListData } from '../types/question'
import './page.css'

const PAGE_SIZE = 10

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

  return '获取问题列表失败，请稍后重试'
}

export function HomePage() {
  const [questions, setQuestions] = useState<QuestionItem[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [selectedTag, setSelectedTag] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1)

  const categories = useMemo(() => {
    const tagSet = new Set<string>()

    questions.forEach((question) => {
      question.tags.forEach((tag) => {
        if (tag.trim()) {
          tagSet.add(tag)
        }
      })
    })

    return ['全部', ...Array.from(tagSet)]
  }, [questions])

  useEffect(() => {
    async function fetchQuestions() {
      setIsLoading(true)
      setError('')

      try {
        const response = await http.get<AuthResponse<QuestionListData>>('/questions', {
          params: {
            page,
            pageSize: PAGE_SIZE,
            keyword: keyword || undefined,
            tag: selectedTag || undefined,
          },
        })

        setQuestions(response.data.data.list)
        setTotal(response.data.data.pagination.total)
      } catch (requestError) {
        setError(getErrorMessage(requestError))
      } finally {
        setIsLoading(false)
      }
    }

    void fetchQuestions()
  }, [keyword, page, selectedTag])

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPage(1)
    setKeyword(searchInput.trim())
  }

  function handleTagChange(tag: string) {
    setPage(1)
    setSelectedTag(tag === '全部' ? '' : tag)
  }

  return (
    <section className="page-card">
      <div className="home-page__header">
        <div className="home-page__hero">
          <span className="home-page__eyebrow">专业问答社区</span>
          <h1 className="page-title">首页问题列表</h1>
          <p className="page-desc">浏览最新问题，按分类筛选，或通过关键字快速搜索，快速进入高质量讨论。</p>
          <div className="home-page__hero-stats">
            <div className="home-page__hero-stat">
              <strong>{total}</strong>
              <span>当前检索结果</span>
            </div>
            <div className="home-page__hero-stat">
              <strong>{categories.length - 1 > 0 ? categories.length - 1 : 0}</strong>
              <span>已展示分类</span>
            </div>
            <div className="home-page__hero-stat">
              <strong>{selectedTag || '全部'}</strong>
              <span>当前筛选</span>
            </div>
          </div>
        </div>

        <form className="home-page__search" onSubmit={handleSearchSubmit}>
          <input
            className="home-page__search-input"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="搜索问题标题或内容"
          />
          <button className="home-page__search-button" type="submit">
            搜索
          </button>
        </form>
      </div>

      <div className="home-page__categories">
        {categories.map((tag) => {
          const isActive = (tag === '全部' && !selectedTag) || tag === selectedTag

          return (
            <button
              key={tag}
              type="button"
              className={isActive ? 'home-page__tag is-active' : 'home-page__tag'}
              onClick={() => handleTagChange(tag)}
            >
              {tag}
            </button>
          )
        })}
      </div>

      {error ? <div className="auth-form__error">{error}</div> : null}

      {isLoading ? (
        <div className="skeleton-grid" aria-hidden="true">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="home-page__skeleton-card">
              <div className="skeleton skeleton--image" />
              <div className="home-page__skeleton-content">
                <div className="question-detail__skeleton-meta">
                  <div className="skeleton skeleton--badge" />
                  <div className="skeleton skeleton--line" style={{ width: '6rem' }} />
                  <div className="skeleton skeleton--line" style={{ width: '8rem' }} />
                </div>
                <div className="skeleton skeleton--title" />
                <div className="skeleton skeleton--line" style={{ width: '88%' }} />
                <div className="skeleton skeleton--line" style={{ width: '72%' }} />
                <div className="question-detail__skeleton-meta">
                  <div className="skeleton skeleton--badge" />
                  <div className="skeleton skeleton--badge" />
                  <div className="skeleton skeleton--badge" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {!isLoading && questions.length === 0 ? (
        <div className="home-page__empty">暂无符合条件的问题，试试切换分类或搜索关键字。</div>
      ) : null}

      {!isLoading && questions.length > 0 ? (
        <div className="home-page__list">
          {questions.map((question) => (
            <QuestionCard key={question.id} question={question} />
          ))}
        </div>
      ) : null}

      <div className="home-page__pagination">
        <button
          className="home-page__page-button"
          type="button"
          onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
          disabled={page === 1 || isLoading}
        >
          上一页
        </button>
        <span className="home-page__page-info">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          className="home-page__page-button"
          type="button"
          onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
          disabled={page >= totalPages || isLoading}
        >
          下一页
        </button>
      </div>
    </section>
  )
}
