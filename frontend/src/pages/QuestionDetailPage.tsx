import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { questionApi, answerApi } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import type { Question, Answer } from '../types';
import './QuestionDetailPage.css';
import 'highlight.js/styles/github.css';

function QuestionDetailPage() {
  const { questionId } = useParams<{ questionId: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [question, setQuestion] = useState<Question | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [answerContent, setAnswerContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 加载问题详情
  const loadQuestion = async () => {
    if (!questionId) return;

    try {
      const response = await questionApi.getQuestionById(Number(questionId));
      setQuestion(response.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || '加载问题失败');
    }
  };

  // 加载回答列表
  const loadAnswers = async () => {
    if (!questionId) return;

    try {
      const response = await answerApi.getAnswers(Number(questionId), {
        sortBy: 'acceptedFirst',
      });
      setAnswers(response.data.data.list);
    } catch (err: any) {
      console.error('加载回答失败:', err);
    }
  };

  // 初始加载
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([loadQuestion(), loadAnswers()]);
      setLoading(false);
    };

    loadData();
  }, [questionId]);

  // 格式化时间
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // 点赞/取消点赞
  const handleLike = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (!questionId || !question) return;

    try {
      if (question.isLiked) {
        await questionApi.unlikeQuestion(Number(questionId));
        setQuestion({
          ...question,
          isLiked: false,
          voteCount: question.voteCount - 1
        });
      } else {
        await questionApi.likeQuestion(Number(questionId));
        setQuestion({
          ...question,
          isLiked: true,
          voteCount: question.voteCount + 1
        });
      }
    } catch (err: any) {
      alert(err.response?.data?.message || '操作失败');
    }
  };

  // 删除问题
  const handleDelete = async () => {
    if (!questionId || !window.confirm('确定要删除这个问题吗？')) return;

    try {
      await questionApi.deleteQuestion(Number(questionId));
      alert('删除成功');
      navigate('/');
    } catch (err: any) {
      alert(err.response?.data?.message || '删除失败');
    }
  };

  // 提交回答
  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (!answerContent.trim()) {
      alert('请输入回答内容');
      return;
    }

    if (!questionId) return;

    setSubmitting(true);

    try {
      await answerApi.createAnswer(Number(questionId), { content: answerContent });
      setAnswerContent('');
      await loadAnswers();
      alert('回答成功');
    } catch (err: any) {
      alert(err.response?.data?.message || '回答失败');
    } finally {
      setSubmitting(false);
    }
  };

  // 采纳回答
  const handleAcceptAnswer = async (answerId: number) => {
    try {
      await answerApi.acceptAnswer(answerId);
      await loadAnswers();
      await loadQuestion();
    } catch (err: any) {
      alert(err.response?.data?.message || '采纳失败');
    }
  };

  // 取消采纳
  const handleUnacceptAnswer = async (answerId: number) => {
    try {
      await answerApi.unacceptAnswer(answerId);
      await loadAnswers();
      await loadQuestion();
    } catch (err: any) {
      alert(err.response?.data?.message || '取消采纳失败');
    }
  };

  // 删除回答
  const handleDeleteAnswer = async (answerId: number) => {
    if (!window.confirm('确定要删除这个回答吗？')) return;

    try {
      await answerApi.deleteAnswer(answerId);
      await loadAnswers();
      alert('删除成功');
    } catch (err: any) {
      alert(err.response?.data?.message || '删除失败');
    }
  };

  // 点赞回答
  const handleLikeAnswer = async (answerId: number) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      const answer = answers.find(a => a.id === answerId);
      if (!answer) return;

      if (answer.isLiked) {
        await answerApi.unlikeAnswer(answerId);
      } else {
        await answerApi.likeAnswer(answerId);
      }
      await loadAnswers();
    } catch (err: any) {
      alert(err.response?.data?.message || '操作失败');
    }
  };

  if (loading) {
    return <div className="loading-state">加载中...</div>;
  }

  if (error || !question) {
    return <div className="error-state">{error || '问题不存在'}</div>;
  }

  const isAuthor = user?.id === question.authorId;

  return (
    <div className="question-detail-container">
      {/* 问题卡片 */}
      <div className="question-detail-card">
        {/* 问题头部 */}
        <div className="question-header">
          <h1 className="question-detail-title">{question.title}</h1>

          {/* 标签 */}
          {question.tags && question.tags.length > 0 && (
            <div className="question-detail-tags">
              {question.tags.map((tag, index) => (
                <span key={index} className="question-detail-tag">
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* 元信息 */}
          <div className="question-detail-meta">
            <div className="question-detail-meta-item">
              <span>作者:</span>
              <span className="question-author">{question.authorName}</span>
            </div>
            <div className="question-detail-meta-item">
              <span>发布时间:</span>
              <span>{formatDate(question.createdAt)}</span>
            </div>
            <div className="question-detail-meta-item">
              <span>👁</span>
              <span>{question.views} 浏览</span>
            </div>
            <div className="question-detail-meta-item">
              <span>💬</span>
              <span>{question.answerCount} 回答</span>
            </div>
            <div className="question-detail-meta-item">
              <span>👍</span>
              <span>{question.voteCount} 点赞</span>
            </div>
            {question.isSolved && (
              <div className="question-solved-badge">
                <span>✓</span>
                <span>已解决</span>
              </div>
            )}
          </div>
        </div>

        {/* 问题内容 */}
        <div className="question-detail-content">
          <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
            {question.content}
          </ReactMarkdown>
        </div>

        {/* 操作栏 */}
        <div className="question-actions">
          <button onClick={handleLike} className={`action-button ${question.isLiked ? 'liked' : ''}`}>
            <span>👍</span>
            <span>{question.isLiked ? '已点赞' : '点赞'}</span>
          </button>

          {isAuthor && (
            <>
              <button
                onClick={() => navigate(`/questions/ask?questionId=${question.id}`)}
                className="action-button"
              >
                <span>✏️</span>
                <span>编辑</span>
              </button>
              <button onClick={handleDelete} className="action-button danger">
                <span>🗑️</span>
                <span>删除</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* 回答区域 */}
      <div className="answers-section">
        <div className="answers-header">
          <h2 className="answers-title">全部回答</h2>
          <span className="answers-count">{answers.length} 个回答</span>
        </div>

        {/* 回答表单 */}
        {isAuthenticated && (
          <form onSubmit={handleSubmitAnswer} className="answer-form">
            <h3 className="answer-form-title">写下你的回答</h3>
            <textarea
              value={answerContent}
              onChange={(e) => setAnswerContent(e.target.value)}
              placeholder="支持 Markdown 格式..."
              className="answer-textarea"
              disabled={submitting}
            />
            <button type="submit" disabled={submitting} className="answer-submit-button">
              {submitting ? '提交中...' : '提交回答'}
            </button>
          </form>
        )}

        {/* 回答列表 */}
        <div className="answers-list">
          {answers.length === 0 ? (
            <div className="empty-state">暂无回答，快来抢沙发吧！</div>
          ) : (
            answers.map((answer) => (
              <div key={answer.id} className={`answer-card ${answer.isAccepted ? 'accepted' : ''}`}>
                <div className="answer-header">
                  <div className="answer-author-info">
                    <span className="answer-author">{answer.authorName}</span>
                    <span className="answer-date">{formatDate(answer.createdAt)}</span>
                  </div>
                  {answer.isAccepted && (
                    <div className="answer-accepted-badge">
                      <span>✓</span>
                      <span>已采纳</span>
                    </div>
                  )}
                </div>

                <div className="answer-content">
                  <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                    {answer.content}
                  </ReactMarkdown>
                </div>

                <div className="answer-actions">
                  <button
                    onClick={() => handleLikeAnswer(answer.id)}
                    className={`action-button ${answer.isLiked ? 'liked' : ''}`}
                  >
                    <span>👍</span>
                    <span>{answer.isLiked ? '已点赞' : '点赞'} ({answer.voteCount})</span>
                  </button>

                  {isAuthor && !answer.isAccepted && (
                    <button onClick={() => handleAcceptAnswer(answer.id)} className="action-button">
                      <span>✓</span>
                      <span>采纳</span>
                    </button>
                  )}

                  {isAuthor && answer.isAccepted && (
                    <button onClick={() => handleUnacceptAnswer(answer.id)} className="action-button">
                      <span>✗</span>
                      <span>取消采纳</span>
                    </button>
                  )}

                  {user?.id === answer.authorId && (
                    <button onClick={() => handleDeleteAnswer(answer.id)} className="action-button danger">
                      <span>🗑️</span>
                      <span>删除</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default QuestionDetailPage;
