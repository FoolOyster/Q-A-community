import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { questionApi } from '../services/api';
import type { Question } from '../types';
import './HomePage.css';

function HomePage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'hot' | 'unanswered'>('latest');

  const pageSize = 10;
  const totalPages = Math.ceil(total / pageSize);

  // 常用标签列表
  const popularTags = ['Vue', 'React', 'JavaScript', 'TypeScript', 'Node.js', 'Python', 'Java'];

  // 加载问题列表
  const loadQuestions = async () => {
    setLoading(true);
    setError('');

    try {
      const isUnansweredMode = sortBy === 'unanswered';
      const response = await questionApi.getQuestions({
        page,
        pageSize,
        keyword: keyword || undefined,
        tag: selectedTag || undefined,
        status: isUnansweredMode ? 'unsolved' : undefined,
        sortBy,
      });

      setQuestions(response.data.data.list);
      setTotal(response.data.data.pagination.total);
    } catch (err: any) {
      setError(err.response?.data?.message || '加载失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  // 页面加载和筛选条件变化时重新加载
  useEffect(() => {
    loadQuestions();
  }, [page, keyword, selectedTag, sortBy]);

  // 搜索处理
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setKeyword(searchInput);
    setPage(1);
  };

  // 标签筛选
  const handleTagClick = (tag: string) => {
    setSelectedTag(tag === selectedTag ? '' : tag);
    setPage(1);
  };

  // 格式化时间
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 7) return `${days} 天前`;
    return date.toLocaleDateString('zh-CN');
  };

  return (
    <div className="home-container">
      {/* 搜索栏 */}
      <form onSubmit={handleSearch} className="search-form">
        <input
          type="text"
          placeholder="搜索问题..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="search-input"
        />
        <button type="submit" className="search-button">
          搜索
        </button>
      </form>

      {/* 标签筛选 */}
      <div className="tags-container">
        <div className="tags-wrapper">
          <span className="tags-label">分类:</span>
          {popularTags.map((tag) => (
            <button
              key={tag}
              onClick={() => handleTagClick(tag)}
              className={`tag-button ${selectedTag === tag ? 'active' : ''}`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* 排序选项 */}
      <div className="sort-container">
        <span className="sort-label">排序:</span>
        <button
          onClick={() => setSortBy('latest')}
          className={`sort-button ${sortBy === 'latest' ? 'active' : ''}`}
        >
          最新
        </button>
        <button
          onClick={() => setSortBy('hot')}
          className={`sort-button ${sortBy === 'hot' ? 'active' : ''}`}
        >
          热门
        </button>
        <button
          onClick={() => setSortBy('unanswered')}
          className={`sort-button ${sortBy === 'unanswered' ? 'active' : ''}`}
        >
          待回答
        </button>
      </div>

      {/* 加载状态 */}
      {loading && <div className="loading-state">加载中...</div>}

      {/* 错误提示 */}
      {error && <div className="error-state">{error}</div>}

      {/* 问题列表 */}
      {!loading && !error && (
        <>
          <div className="questions-list">
            {questions.length === 0 ? (
              <div className="empty-state">暂无问题</div>
            ) : (
              questions.map((question) => (
                <Link
                  key={question.id}
                  to={`/questions/${question.id}`}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <div className="question-card">
                    <div className="question-card-content">
                      {/* 封面 */}
                      {question.cover && (
                        <img
                          src={question.cover}
                          alt={question.title}
                          className="question-cover"
                        />
                      )}

                      {/* 内容 */}
                      <div className="question-content">
                        {/* 标题 */}
                        <h3 className="question-title">{question.title}</h3>

                        {/* 标签 */}
                        {question.tags && question.tags.length > 0 && (
                          <div className="question-tags">
                            {question.tags.map((tag, index) => (
                              <span key={index} className="question-tag">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* 元信息 */}
                        <div className="question-meta">
                          <span className="question-meta-item">{question.authorName}</span>
                          <span className="question-meta-item">{formatDate(question.createdAt)}</span>
                          <span className="question-meta-item">👁 {question.views}</span>
                          <span className="question-meta-item">💬 {question.answerCount}</span>
                          <span className="question-meta-item">👍 {question.voteCount}</span>
                          {question.isSolved && (
                            <span className="question-solved">✓ 已解决</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>

          {/* 分页 */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="pagination-button"
              >
                上一页
              </button>

              <span className="pagination-info">
                第 {page} / {totalPages} 页
              </span>

              <button
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
                className="pagination-button"
              >
                下一页
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default HomePage;
