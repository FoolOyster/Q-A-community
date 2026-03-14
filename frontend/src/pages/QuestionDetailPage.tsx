import { startTransition, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { questionApi, answerApi, commentApi } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useDialog } from '../hooks/useDialog';
import type { Question, Answer, AnswerComment, AnswerSortBy, SortDirection } from '../types';
import './QuestionDetailPage.css';
import 'highlight.js/styles/github.css';

const ANSWER_PAGE_SIZE = 10;
const COMMENT_PAGE_SIZE = 10;
type AnswerSortOption = 'acceptedFirst' | 'timeAsc' | 'timeDesc' | 'hot';
type AnswerCommentState = {
  inputVisible: boolean;
  initialized: boolean;
  list: AnswerComment[];
  page: number;
  total: number;
  visibleCount: number;
  loading: boolean;
  submitting: boolean;
  input: string;
};

function createDefaultCommentState(): AnswerCommentState {
  return {
    inputVisible: false,
    initialized: false,
    list: [],
    page: 1,
    total: 0,
    visibleCount: 3,
    loading: false,
    submitting: false,
    input: '',
  };
}

function QuestionDetailPage() {
  const { questionId } = useParams<{ questionId: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showAlert, showConfirm } = useDialog();

  const [question, setQuestion] = useState<Question | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);
  const [answersLoading, setAnswersLoading] = useState(false);
  const [error, setError] = useState('');
  const [answerContent, setAnswerContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [answersPage, setAnswersPage] = useState(1);
  const [answersTotal, setAnswersTotal] = useState(0);
  const [answerSortOption, setAnswerSortOption] = useState<AnswerSortOption>('acceptedFirst');
  const [commentStates, setCommentStates] = useState<Record<number, AnswerCommentState>>({});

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

    setAnswersLoading(true);

    try {
      const answerSortParams = getAnswerSortParams(answerSortOption);
      const response = await answerApi.getAnswers(Number(questionId), {
        page: answersPage,
        pageSize: ANSWER_PAGE_SIZE,
        sortBy: answerSortParams.sortBy,
        sortDirection: answerSortParams.sortDirection,
      });
      startTransition(() => {
        setAnswers(response.data.data.list);
        setAnswersTotal(response.data.data.pagination.total);
      });
    } catch (err: any) {
      console.error('加载回答失败:', err);
    } finally {
      setAnswersLoading(false);
    }
  };

  // 初始加载
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await loadQuestion();
      setLoading(false);
    };

    loadData();
  }, [questionId]);

  useEffect(() => {
    loadAnswers();
  }, [questionId, answersPage, answerSortOption]);

  useEffect(() => {
    if (answers.length === 0) {
      return;
    }

    for (const answer of answers) {
      const currentState = commentStates[answer.id];

      if (answer.commentCount === 0) {
        updateCommentState(answer.id, (state) => ({
          ...state,
          initialized: true,
          list: [],
          total: 0,
          visibleCount: 3,
          loading: false,
        }));
        continue;
      }

      if (!currentState?.initialized && !currentState?.loading) {
        loadComments(answer.id, 1, false);
      }
    }
  }, [answers]);

  const updateCommentState = (
    answerId: number,
    updater: (state: AnswerCommentState) => AnswerCommentState
  ) => {
    setCommentStates((current) => {
      const baseState = current[answerId] || createDefaultCommentState();
      return {
        ...current,
        [answerId]: updater(baseState),
      };
    });
  };

  const updateAnswerCommentCount = (answerId: number, delta: number) => {
    if (!delta) {
      return;
    }

    setAnswers((current) =>
      current.map((answer) =>
        answer.id === answerId
          ? {
              ...answer,
              commentCount: Math.max(answer.commentCount + delta, 0),
            }
          : answer
      )
    );
  };

  const loadComments = async (
    answerId: number,
    page = 1,
    showError = true,
    append = false,
    targetVisibleCount = 3
  ) => {
    updateCommentState(answerId, (state) => ({
      ...state,
      loading: true,
      page,
    }));

    try {
      const response = await commentApi.getComments(answerId, {
        page,
        pageSize: COMMENT_PAGE_SIZE,
      });

      updateCommentState(answerId, (state) => ({
        ...state,
        initialized: true,
        list: append ? [...state.list, ...response.data.data.list] : response.data.data.list,
        total: response.data.data.pagination.total,
        page,
        visibleCount: Math.min(targetVisibleCount, response.data.data.pagination.total),
        loading: false,
      }));
    } catch (err: any) {
      updateCommentState(answerId, (state) => ({
        ...state,
        loading: false,
      }));
      if (showError) {
        await showAlert({
          title: '加载失败',
          message: err.response?.data?.message || '加载评论失败',
          variant: 'error',
        });
      } else {
        console.error('加载评论失败:', err);
      }
    }
  };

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
      await showAlert({
        title: '操作失败',
        message: err.response?.data?.message || '操作失败',
        variant: 'error',
      });
    }
  };

  // 删除问题
  const handleDelete = async () => {
    if (!questionId) return;

    const confirmed = await showConfirm({
      title: '删除问题',
      message: '确定要删除这个问题吗？删除后将同时移除相关回答和点赞数据。',
      variant: 'warning',
      confirmText: '确认删除',
    });

    if (!confirmed) return;

    try {
      await questionApi.deleteQuestion(Number(questionId));
      await showAlert({
        title: '删除成功',
        message: '问题已删除。',
        variant: 'success',
      });
      navigate('/');
    } catch (err: any) {
      await showAlert({
        title: '删除失败',
        message: err.response?.data?.message || '删除失败',
        variant: 'error',
      });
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
      await showAlert({
        title: '内容不能为空',
        message: '请输入回答内容。',
        variant: 'warning',
      });
      return;
    }

    if (!questionId) return;

    setSubmitting(true);

    try {
      await answerApi.createAnswer(Number(questionId), { content: answerContent });
      setAnswerContent('');
      setAnswersPage(1);
      await loadAnswers();
      await loadQuestion();
      await showAlert({
        title: '回答成功',
        message: '你的回答已成功发布。',
        variant: 'success',
      });
    } catch (err: any) {
      await showAlert({
        title: '回答失败',
        message: err.response?.data?.message || '回答失败',
        variant: 'error',
      });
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
      await showAlert({
        title: '采纳失败',
        message: err.response?.data?.message || '采纳失败',
        variant: 'error',
      });
    }
  };

  // 取消采纳
  const handleUnacceptAnswer = async (answerId: number) => {
    try {
      await answerApi.unacceptAnswer(answerId);
      await loadAnswers();
      await loadQuestion();
    } catch (err: any) {
      await showAlert({
        title: '取消采纳失败',
        message: err.response?.data?.message || '取消采纳失败',
        variant: 'error',
      });
    }
  };

  // 删除回答
  const handleDeleteAnswer = async (answerId: number) => {
    const confirmed = await showConfirm({
      title: '删除回答',
      message: '确定要删除这个回答吗？',
      variant: 'warning',
      confirmText: '确认删除',
    });

    if (!confirmed) return;

    try {
      await answerApi.deleteAnswer(answerId);
      const nextPage =
        answers.length === 1 && answersPage > 1 ? answersPage - 1 : answersPage;
      setAnswersPage(nextPage);
      if (nextPage === answersPage) {
        await loadAnswers();
      }
      await loadQuestion();
      await showAlert({
        title: '删除成功',
        message: '回答已删除。',
        variant: 'success',
      });
    } catch (err: any) {
      await showAlert({
        title: '删除失败',
        message: err.response?.data?.message || '删除失败',
        variant: 'error',
      });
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
      await showAlert({
        title: '操作失败',
        message: err.response?.data?.message || '操作失败',
        variant: 'error',
      });
    }
  };

  const handleToggleComments = async (answerId: number) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    updateCommentState(answerId, (state) => ({
      ...state,
      inputVisible: !state.inputVisible,
    }));
  };

  const handleCommentInputChange = (answerId: number, value: string) => {
    updateCommentState(answerId, (state) => ({
      ...state,
      input: value,
    }));
  };

  const handleSubmitComment = async (answerId: number) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const currentState = commentStates[answerId] || createDefaultCommentState();
    const content = currentState.input.trim();

    if (!content) {
      await showAlert({
        title: '内容不能为空',
        message: '请输入评论内容。',
        variant: 'warning',
      });
      return;
    }

    updateCommentState(answerId, (state) => ({
      ...state,
      submitting: true,
    }));

    try {
      await commentApi.createComment(answerId, { content });
      updateCommentState(answerId, (state) => ({
        ...state,
        input: '',
        submitting: false,
      }));
      await loadComments(answerId, 1, true, false, Math.max(currentState.visibleCount, 3));
      updateAnswerCommentCount(answerId, 1);
    } catch (err: any) {
      updateCommentState(answerId, (state) => ({
        ...state,
        submitting: false,
      }));
      await showAlert({
        title: '评论失败',
        message: err.response?.data?.message || '评论失败',
        variant: 'error',
      });
    }
  };

  const handleDeleteComment = async (answerId: number, commentId: number) => {
    const confirmed = await showConfirm({
      title: '删除评论',
      message: '确定要删除这条评论吗？',
      variant: 'warning',
      confirmText: '确认删除',
    });

    if (!confirmed) {
      return;
    }

    const currentState = commentStates[answerId] || createDefaultCommentState();
    const nextPage =
      currentState.list.length === 1 && currentState.page > 1 ? currentState.page - 1 : currentState.page;

    try {
      await commentApi.deleteComment(commentId);
      const nextVisibleCount = Math.max(
        Math.min((currentState.visibleCount || 3) - 1, currentState.total - 1),
        3
      );
      await loadComments(answerId, nextPage, true, false, nextVisibleCount);
      updateAnswerCommentCount(answerId, -1);
    } catch (err: any) {
      await showAlert({
        title: '删除评论失败',
        message: err.response?.data?.message || '删除评论失败',
        variant: 'error',
      });
    }
  };

  const handleExpandMoreComments = async (answerId: number) => {
    const currentState = commentStates[answerId] || createDefaultCommentState();
    const nextVisibleCount = Math.min(currentState.visibleCount + 5, currentState.total);

    if (currentState.list.length >= nextVisibleCount || currentState.list.length >= currentState.total) {
      updateCommentState(answerId, (state) => ({
        ...state,
        visibleCount: nextVisibleCount,
      }));
      return;
    }

    await loadComments(answerId, currentState.page + 1, true, true, nextVisibleCount);
  };

  const handleCollapseComments = (answerId: number) => {
    updateCommentState(answerId, (state) => ({
      ...state,
      visibleCount: 3,
    }));
  };

  if (loading) {
    return <div className="loading-state">加载中...</div>;
  }

  if (error || !question) {
    return <div className="error-state">{error || '问题不存在'}</div>;
  }

  const isAuthor = user?.id === question.authorId;
  const totalAnswerPages = Math.max(Math.ceil(answersTotal / ANSWER_PAGE_SIZE), 1);
  const handleAnswerSortOptionChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setAnswersPage(1);
    setAnswerSortOption(event.target.value as AnswerSortOption);
  };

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
          <div>
            <h2 className="answers-title">全部回答</h2>
            <span className="answers-count">共 {answersTotal} 个回答</span>
          </div>
          <div className="answers-toolbar">
            <label className="answers-sort-select-wrapper">
              <span className="answers-sort-label">回答排序</span>
              <select
                value={answerSortOption}
                onChange={handleAnswerSortOptionChange}
                className="answers-sort-select"
              >
                <option value="acceptedFirst">已采纳</option>
                <option value="timeAsc">时间正序</option>
                <option value="timeDesc">时间倒序</option>
                <option value="hot">热度</option>
              </select>
            </label>
          </div>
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
          {answersLoading ? (
            <div className="loading-state compact">回答加载中...</div>
          ) : answers.length === 0 ? (
            <div className="empty-state">暂无回答，快来抢沙发吧！</div>
          ) : (
            answers.map((answer) => (
              <div key={answer.id} className={`answer-card ${answer.isAccepted ? 'accepted' : ''}`}>
                {(() => {
                  const commentState = commentStates[answer.id] || createDefaultCommentState();
                  const visibleComments = commentState.list.slice(0, commentState.visibleCount);
                  const canExpandMore = !commentState.loading && commentState.total > commentState.visibleCount;
                  const canCollapseComments =
                    !commentState.loading && commentState.total > 3 && commentState.visibleCount >= commentState.total;

                  return (
                    <>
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

                  <button onClick={() => handleToggleComments(answer.id)} className="action-button">
                    <span>💬</span>
                    <span>评论 ({answer.commentCount})</span>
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

                <div className="comments-section">
                  <div className="comments-section-header">
                    <h4 className="comments-title">回答评论</h4>
                    <span className="comments-count">
                      共 {commentState.total ?? answer.commentCount} 条
                    </span>
                  </div>

                  {commentState.inputVisible && (
                    isAuthenticated ? (
                      <div className="comment-form">
                        <textarea
                          value={commentState.input || ''}
                          onChange={(event) => handleCommentInputChange(answer.id, event.target.value)}
                          placeholder="写下你的评论..."
                          className="comment-textarea"
                          maxLength={500}
                          disabled={commentState.submitting}
                        />
                        <div className="comment-form-footer">
                          <span className="comment-form-hint">
                            {(commentState.input || '').length}/500
                          </span>
                          <button
                            type="button"
                            className="comment-submit-button"
                            disabled={commentState.submitting}
                            onClick={() => handleSubmitComment(answer.id)}
                          >
                            {commentState.submitting ? '提交中...' : '发表评论'}
                          </button>
                        </div>
                      </div>
                    ) : null
                  )}

                  {commentState.loading ? (
                    <div className="loading-state compact">评论加载中...</div>
                  ) : visibleComments.length > 0 ? (
                    <div className="comments-list">
                      {visibleComments.map((comment) => (
                        <div key={comment.id} className="comment-item">
                          <div className="comment-meta">
                            <div className="comment-author-group">
                              <span className="comment-author">{comment.authorName}</span>
                              <span className="comment-date">{formatDate(comment.createdAt)}</span>
                            </div>
                            {user?.id === comment.authorId && (
                              <button
                                type="button"
                                className="comment-delete-button"
                                onClick={() => handleDeleteComment(answer.id, comment.id)}
                              >
                                删除
                              </button>
                            )}
                          </div>
                          <p className="comment-content">{comment.content}</p>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {(canExpandMore || canCollapseComments) && (
                    <div className="comments-more-actions">
                      {canExpandMore && (
                        <button
                          type="button"
                          className="comment-more-button"
                          onClick={() => handleExpandMoreComments(answer.id)}
                        >
                          展开更多评论
                        </button>
                      )}
                      {canCollapseComments && (
                        <button
                          type="button"
                          className="comment-more-button"
                          onClick={() => handleCollapseComments(answer.id)}
                        >
                          折叠评论
                        </button>
                      )}
                    </div>
                  )}
                </div>
                    </>
                  );
                })()}
              </div>
            ))
          )}
        </div>

        {answersTotal > ANSWER_PAGE_SIZE && (
          <div className="answers-pagination">
            <button
              type="button"
              className="answers-page-button"
              onClick={() => setAnswersPage((current) => Math.max(current - 1, 1))}
              disabled={answersPage === 1 || answersLoading}
            >
              上一页
            </button>
            <span className="answers-page-info">
              第 {answersPage} / {totalAnswerPages} 页
            </span>
            <button
              type="button"
              className="answers-page-button"
              onClick={() => setAnswersPage((current) => Math.min(current + 1, totalAnswerPages))}
              disabled={answersPage === totalAnswerPages || answersLoading}
            >
              下一页
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function getAnswerSortParams(answerSortOption: AnswerSortOption): {
  sortBy: AnswerSortBy;
  sortDirection?: SortDirection;
} {
  // 按当前需求定义：
  // 时间倒序 = 距今最远排前头，对应后端 created_at ASC
  // 时间正序 = 距今最近排前头，对应后端 created_at DESC
  if (answerSortOption === 'timeDesc') {
    return {
      sortBy: 'latest',
      sortDirection: 'asc',
    };
  }

  if (answerSortOption === 'timeAsc') {
    return {
      sortBy: 'latest',
      sortDirection: 'desc',
    };
  }

  if (answerSortOption === 'hot') {
    return {
      sortBy: 'hot',
    };
  }

  return {
    sortBy: 'acceptedFirst',
  };
}

export default QuestionDetailPage;
