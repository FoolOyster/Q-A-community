import { useEffect, useMemo, useState } from 'react'
import { AnswerCard } from '../components/AnswerCard'
import { QuestionCard } from '../components/QuestionCard'
import { http } from '../lib/http'
import type { AuthResponse, AuthUser } from '../types/auth'
import type { AnswerListData, QuestionListData } from '../types/question'
import './page.css'

type ProfileTab = 'overview' | 'questions' | 'answers'

interface ProfileResponseData extends AuthUser {
  stats: NonNullable<AuthUser['stats']>
}

const PAGE_SIZE = 10
const TABS: Array<{ key: ProfileTab; label: string }> = [
  { key: 'overview', label: '概览' },
  { key: 'questions', label: '我的问题' },
  { key: 'answers', label: '我的回答' },
]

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

  return '加载失败，请稍后重试'
}

export function ProfilePage() {
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview')
  const [profile, setProfile] = useState<ProfileResponseData | null>(null)
  const [questionPage, setQuestionPage] = useState(1)
  const [answerPage, setAnswerPage] = useState(1)
  const [questionTotal, setQuestionTotal] = useState(0)
  const [answerTotal, setAnswerTotal] = useState(0)
  const [questions, setQuestions] = useState<QuestionListData['list']>([])
  const [answers, setAnswers] = useState<AnswerListData['list']>([])
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false)
  const [isLoadingAnswers, setIsLoadingAnswers] = useState(false)
  const [error, setError] = useState('')

  const questionTotalPages = Math.max(Math.ceil(questionTotal / PAGE_SIZE), 1)
  const answerTotalPages = Math.max(Math.ceil(answerTotal / PAGE_SIZE), 1)

  const statCards = useMemo(() => {
    if (!profile?.stats) {
      return []
    }

    return [
      { label: '当前积分', value: profile.points, hint: '持续互动可积累更多积分' },
      { label: '发布问题', value: profile.stats.questionCount, hint: '你发起的全部讨论' },
      { label: '回答问题', value: profile.stats.answerCount, hint: '你贡献的全部回答' },
      { label: '总获赞数', value: profile.stats.totalLikeCount, hint: '问题获赞 + 回答获赞' },
      { label: '问题浏览量', value: profile.stats.questionViewCount, hint: '你问题的累计浏览次数' },
      { label: '回答被采纳', value: profile.stats.acceptedAnswerCount, hint: '被采纳回答的累计次数' },
    ]
  }, [profile])

  useEffect(() => {
    async function fetchProfile() {
      setIsLoadingProfile(true)
      setError('')

      try {
        const response = await http.get<AuthResponse<ProfileResponseData>>('/me/profile')
        setProfile(response.data.data)
      } catch (requestError) {
        setError(getErrorMessage(requestError))
      } finally {
        setIsLoadingProfile(false)
      }
    }

    void fetchProfile()
  }, [])

  useEffect(() => {
    if (activeTab !== 'questions') {
      return
    }

    async function fetchQuestions() {
      setIsLoadingQuestions(true)

      try {
        const response = await http.get<AuthResponse<QuestionListData>>('/me/questions', {
          params: {
            page: questionPage,
            pageSize: PAGE_SIZE,
            sortBy: 'latest',
          },
        })

        setQuestions(response.data.data.list)
        setQuestionTotal(response.data.data.pagination.total)
      } catch (requestError) {
        setError(getErrorMessage(requestError))
      } finally {
        setIsLoadingQuestions(false)
      }
    }

    void fetchQuestions()
  }, [activeTab, questionPage])

  useEffect(() => {
    if (activeTab !== 'answers') {
      return
    }

    async function fetchAnswers() {
      setIsLoadingAnswers(true)

      try {
        const response = await http.get<AuthResponse<AnswerListData>>('/me/answers', {
          params: {
            page: answerPage,
            pageSize: PAGE_SIZE,
            sortBy: 'acceptedFirst',
          },
        })

        setAnswers(response.data.data.list)
        setAnswerTotal(response.data.data.pagination.total)
      } catch (requestError) {
        setError(getErrorMessage(requestError))
      } finally {
        setIsLoadingAnswers(false)
      }
    }

    void fetchAnswers()
  }, [activeTab, answerPage])

  if (isLoadingProfile) {
    return (
      <section className="page-card placeholder-page" aria-hidden="true">
        <div className="skeleton skeleton--title" />
        <div className="profile-page__stats-grid">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="profile-page__stat-card">
              <div className="skeleton skeleton--line" style={{ width: '5rem' }} />
              <div className="skeleton skeleton--title" style={{ width: '60%' }} />
              <div className="skeleton skeleton--line" style={{ width: '80%' }} />
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (error && !profile) {
    return <section className="page-card">{error}</section>
  }

  if (!profile) {
    return <section className="page-card">个人信息不存在</section>
  }

  return (
    <section className="profile-page">
      <article className="page-card">
        <div className="profile-page__hero">
          <div className="profile-page__identity">
            <div className="profile-page__avatar">{profile.username.slice(0, 1).toUpperCase()}</div>
            <div>
              <span className="home-page__eyebrow">个人中心</span>
              <h1 className="page-title">{profile.username}</h1>
              <p className="page-desc">{profile.email}</p>
            </div>
          </div>

          <div className="profile-page__point-card">
            <span>当前积分</span>
            <strong>{profile.points}</strong>
            <small>持续参与社区互动可获得更多积分</small>
          </div>
        </div>
      </article>

      {error ? <div className="auth-form__error">{error}</div> : null}

      <section className="profile-page__stats-grid">
        {statCards.map((item) => (
          <article key={item.label} className="profile-page__stat-card">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            <small>{item.hint}</small>
          </article>
        ))}
      </section>

      <section className="page-card">
        <div className="profile-page__tabs">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={activeTab === tab.key ? 'profile-page__tab is-active' : 'profile-page__tab'}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' ? (
          <div className="profile-page__overview-grid">
            <div className="profile-page__overview-card">
              <strong>问题表现</strong>
              <span>问题获赞 {profile.stats?.questionLikeCount ?? 0}</span>
              <span>问题浏览 {profile.stats?.questionViewCount ?? 0}</span>
              <span>已发布问题 {profile.stats?.questionCount ?? 0}</span>
            </div>
            <div className="profile-page__overview-card">
              <strong>回答表现</strong>
              <span>回答获赞 {profile.stats?.answerLikeCount ?? 0}</span>
              <span>回答总数 {profile.stats?.answerCount ?? 0}</span>
              <span>被采纳 {profile.stats?.acceptedAnswerCount ?? 0}</span>
            </div>
          </div>
        ) : null}

        {activeTab === 'questions' ? (
          <div className="profile-page__section">
            {isLoadingQuestions ? (
              <div className="skeleton-grid" aria-hidden="true">
                {Array.from({ length: 2 }).map((_, index) => (
                  <div key={index} className="home-page__skeleton-card">
                    <div className="skeleton skeleton--image" />
                    <div className="home-page__skeleton-content">
                      <div className="question-detail__skeleton-meta">
                        <div className="skeleton skeleton--badge" />
                        <div className="skeleton skeleton--line" style={{ width: '6rem' }} />
                      </div>
                      <div className="skeleton skeleton--title" />
                      <div className="skeleton skeleton--line" style={{ width: '86%' }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : questions.length > 0 ? (
              <>
                <div className="home-page__list">
                  {questions.map((question) => (
                    <QuestionCard key={question.id} question={question} />
                  ))}
                </div>
                <div className="home-page__pagination">
                  <button
                    className="home-page__page-button"
                    type="button"
                    onClick={() => setQuestionPage((prev) => Math.max(prev - 1, 1))}
                    disabled={questionPage === 1}
                  >
                    上一页
                  </button>
                  <span className="home-page__page-info">
                    第 {questionPage} / {questionTotalPages} 页，共 {questionTotal} 条
                  </span>
                  <button
                    className="home-page__page-button"
                    type="button"
                    onClick={() => setQuestionPage((prev) => Math.min(prev + 1, questionTotalPages))}
                    disabled={questionPage >= questionTotalPages}
                  >
                    下一页
                  </button>
                </div>
              </>
            ) : (
              <div className="home-page__empty">你还没有发布问题，去写下第一个问题吧。</div>
            )}
          </div>
        ) : null}

        {activeTab === 'answers' ? (
          <div className="profile-page__section">
            {isLoadingAnswers ? (
              <div className="skeleton-grid" aria-hidden="true">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="question-detail__answer">
                    <div className="question-detail__skeleton-meta">
                      <div className="skeleton skeleton--badge" />
                      <div className="skeleton skeleton--line" style={{ width: '7rem' }} />
                    </div>
                    <div className="question-detail__skeleton-body">
                      <div className="skeleton skeleton--line" style={{ width: '88%' }} />
                      <div className="skeleton skeleton--line" style={{ width: '74%' }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : answers.length > 0 ? (
              <>
                <div className="profile-page__answer-list">
                  {answers.map((answer) => (
                    <AnswerCard key={answer.id} answer={answer} />
                  ))}
                </div>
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
                    第 {answerPage} / {answerTotalPages} 页，共 {answerTotal} 条
                  </span>
                  <button
                    className="home-page__page-button"
                    type="button"
                    onClick={() => setAnswerPage((prev) => Math.min(prev + 1, answerTotalPages))}
                    disabled={answerPage >= answerTotalPages}
                  >
                    下一页
                  </button>
                </div>
              </>
            ) : (
              <div className="home-page__empty">你还没有回答过问题，去参与一次讨论吧。</div>
            )}
          </div>
        ) : null}
      </section>
    </section>
  )
}
