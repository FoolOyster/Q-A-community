import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { userApi } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import type { Question, Answer } from '../types';
import './ProfilePage.css';

interface UserProfile {
  id: number;
  username: string;
  email: string;
  avatar: string | null;
  points: number;
  createdAt: string;
  stats: {
    questionCount: number;
    answerCount: number;
    questionLikeCount: number;
    answerLikeCount: number;
    totalLikeCount: number;
    questionViewCount: number;
    acceptedAnswerCount: number;
  };
}

type TabType = 'overview' | 'questions' | 'answers';

function ProfilePage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [questionsPage, setQuestionsPage] = useState(1);
  const [answersPage, setAnswersPage] = useState(1);
  const [questionsTotal, setQuestionsTotal] = useState(0);
  const [answersTotal, setAnswersTotal] = useState(0);

  const pageSize = 10;

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    loadProfile();
  }, [isAuthenticated]);

  useEffect(() => {
    if (activeTab === 'questions') {
      loadQuestions();
    } else if (activeTab === 'answers') {
      loadAnswers();
    }
  }, [activeTab, questionsPage, answersPage]);

  const loadProfile = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await userApi.getProfile();
      setProfile(response.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || '加载个人信息失败');
    } finally {
      setLoading(false);
    }
  };

  const loadQuestions = async () => {
    try {
      const response = await userApi.getMyQuestions({
        page: questionsPage,
        pageSize,
        sortBy: 'latest',
      });
      setQuestions(response.data.data.list);
      setQuestionsTotal(response.data.data.pagination.total);
    } catch (err: any) {
      console.error('加载问题列表失败:', err);
    }
  };

  const loadAnswers = async () => {
    try {
      const response = await userApi.getMyAnswers({
        page: answersPage,
        pageSize,
        sortBy: 'latest',
      });
      setAnswers(response.data.data.list);
      setAnswersTotal(response.data.data.pagination.total);
    } catch (err: any) {
      console.error('加载回答列表失败:', err);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const getExcerpt = (content: string, maxLength: number = 150) => {
    const plainText = content.replace(/[#*`>\-\[\]()]/g, '').trim();
    return plainText.length > maxLength
      ? plainText.substring(0, maxLength) + '...'
      : plainText;
  };

  if (loading) {
    return <div className="loading-state">加载中...</div>;
  }

  if (error || !profile) {
    return <div className="error-state">{error || '加载失败'}</div>;
  }

  const questionsTotalPages = Math.ceil(questionsTotal / pageSize);
  const answersTotalPages = Math.ceil(answersTotal / pageSize);

  return (
    <div className="profile-container">
      {/* 用户信息卡片 */}
      <div className="profile-header-card">
        <div className="profile-avatar-section">
          {profile.avatar ? (
            <img src={profile.avatar} alt={profile.username} className="profile-avatar" />
          ) : (
            <div className="profile-avatar-placeholder">
              {profile.username.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <div className="profile-info-section">
          <h1 className="profile-username">{profile.username}</h1>
          <p className="profile-email">{profile.email}</p>
          <div className="profile-meta">
            <span className="profile-points">
              <span className="profile-points-icon">⭐</span>
              {profile.points} 积分
            </span>
            <span className="profile-join-date">
              加入于 {formatDate(profile.createdAt)}
            </span>
          </div>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="profile-stats-grid">
        <div className="stat-card">
          <div className="stat-icon">📝</div>
          <div className="stat-content">
            <div className="stat-value">{profile.stats.questionCount}</div>
            <div className="stat-label">提问</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">💬</div>
          <div className="stat-content">
            <div className="stat-value">{profile.stats.answerCount}</div>
            <div className="stat-label">回答</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">👍</div>
          <div className="stat-content">
            <div className="stat-value">{profile.stats.totalLikeCount}</div>
            <div className="stat-label">获赞</div>
            <div className="stat-breakdown">
              问题 {profile.stats.questionLikeCount} · 回答 {profile.stats.answerLikeCount}
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">👁</div>
          <div className="stat-content">
            <div className="stat-value">{profile.stats.questionViewCount}</div>
            <div className="stat-label">浏览</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">✓</div>
          <div className="stat-content">
            <div className="stat-value">{profile.stats.acceptedAnswerCount}</div>
            <div className="stat-label">被采纳</div>
          </div>
        </div>
      </div>

      {/* 标签页 */}
      <div className="profile-tabs">
        <button
          onClick={() => setActiveTab('overview')}
          className={`tab-button ${activeTab === 'overview' ? 'active' : ''}`}
        >
          概览
        </button>
        <button
          onClick={() => setActiveTab('questions')}
          className={`tab-button ${activeTab === 'questions' ? 'active' : ''}`}
        >
          我的问题 ({profile.stats.questionCount})
        </button>
        <button
          onClick={() => setActiveTab('answers')}
          className={`tab-button ${activeTab === 'answers' ? 'active' : ''}`}
        >
          我的回答 ({profile.stats.answerCount})
        </button>
      </div>

      {/* 标签页内容 */}
      <div className="profile-tab-content">
        {activeTab === 'overview' && (
          <div className="overview-section">
            <div className="overview-card">
              <h2 className="overview-title">个人成就</h2>
              <div className="achievement-list">
                <div className="achievement-item">
                  <span className="achievement-icon">🏆</span>
                  <span className="achievement-text">
                    共获得 {profile.stats.totalLikeCount} 个赞
                  </span>
                </div>
                <div className="achievement-item">
                  <span className="achievement-icon">📊</span>
                  <span className="achievement-text">
                    问题被浏览 {profile.stats.questionViewCount} 次
                  </span>
                </div>
                <div className="achievement-item">
                  <span className="achievement-icon">✅</span>
                  <span className="achievement-text">
                    {profile.stats.acceptedAnswerCount} 个回答被采纳
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'questions' && (
          <div className="questions-section">
            {questions.length === 0 ? (
              <div className="empty-state">
                <p>还没有发布问题</p>
                <Link to="/questions/ask" className="empty-action-button">
                  发布第一个问题
                </Link>
              </div>
            ) : (
              <>
                <div className="content-list">
                  {questions.map((question) => (
                    <Link
                      key={question.id}
                      to={`/questions/${question.id}`}
                      className="content-card"
                    >
                      {question.cover && (
                        <img
                          src={question.cover}
                          alt={question.title}
                          className="content-cover"
                        />
                      )}
                      <div className="content-body">
                        <h3 className="content-title">{question.title}</h3>
                        <p className="content-excerpt">{getExcerpt(question.content)}</p>
                        {question.tags && question.tags.length > 0 && (
                          <div className="content-tags">
                            {question.tags.map((tag, index) => (
                              <span key={index} className="content-tag">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="content-meta">
                          <span className="content-meta-item">
                            👁 {question.views} 浏览
                          </span>
                          <span className="content-meta-item">
                            💬 {question.answerCount} 回答
                          </span>
                          <span className="content-meta-item">
                            👍 {question.voteCount} 点赞
                          </span>
                          {question.isSolved && (
                            <span className="content-solved">✓ 已解决</span>
                          )}
                          <span className="content-date">
                            {formatDate(question.createdAt)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>

                {questionsTotalPages > 1 && (
                  <div className="pagination">
                    <button
                      onClick={() => setQuestionsPage(questionsPage - 1)}
                      disabled={questionsPage === 1}
                      className="pagination-button"
                    >
                      上一页
                    </button>
                    <span className="pagination-info">
                      第 {questionsPage} / {questionsTotalPages} 页
                    </span>
                    <button
                      onClick={() => setQuestionsPage(questionsPage + 1)}
                      disabled={questionsPage === questionsTotalPages}
                      className="pagination-button"
                    >
                      下一页
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'answers' && (
          <div className="answers-section">
            {answers.length === 0 ? (
              <div className="empty-state">
                <p>还没有回答问题</p>
                <Link to="/" className="empty-action-button">
                  去回答问题
                </Link>
              </div>
            ) : (
              <>
                <div className="content-list">
                  {answers.map((answer) => (
                    <Link
                      key={answer.id}
                      to={`/questions/${answer.questionId}`}
                      className="content-card answer-card"
                    >
                      <div className="content-body">
                        <div className="answer-question-title">
                          回答了问题：{answer.questionTitle}
                        </div>
                        <div className="answer-content-preview">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {getExcerpt(answer.content, 200)}
                          </ReactMarkdown>
                        </div>
                        <div className="content-meta">
                          <span className="content-meta-item">
                            👍 {answer.voteCount} 点赞
                          </span>
                          {answer.isAccepted && (
                            <span className="content-accepted">✓ 已采纳</span>
                          )}
                          <span className="content-date">
                            {formatDate(answer.createdAt)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>

                {answersTotalPages > 1 && (
                  <div className="pagination">
                    <button
                      onClick={() => setAnswersPage(answersPage - 1)}
                      disabled={answersPage === 1}
                      className="pagination-button"
                    >
                      上一页
                    </button>
                    <span className="pagination-info">
                      第 {answersPage} / {answersTotalPages} 页
                    </span>
                    <button
                      onClick={() => setAnswersPage(answersPage + 1)}
                      disabled={answersPage === answersTotalPages}
                      className="pagination-button"
                    >
                      下一页
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProfilePage;
