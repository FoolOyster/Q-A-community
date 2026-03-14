import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { questionApi } from '../services/api';
import type { Question } from '../types';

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
      const response = await questionApi.getQuestions({
        page,
        pageSize,
        keyword: keyword || undefined,
        tag: selectedTag || undefined,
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
    setPage(1); // 重置到第一页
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
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
      {/* 搜索栏 */}
      <div style={{ marginBottom: '2rem' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem' }}>
          <input
            type="text"
            placeholder="搜索问题..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            style={{
              flex: 1,
              padding: '0.75rem 1rem',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '1rem',
            }}
          />
          <button
            type="submit"
            style={{
              padding: '0.75rem 2rem',
              backgroundColor: '#2563eb',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '1rem',
            }}
          >
            搜索
          </button>
        </form>
      </div>

      {/* 标签筛选 */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontWeight: 'bold', marginRight: '0.5rem' }}>分类:</span>
          {popularTags.map((tag) => (
            <button
              key={tag}
              onClick={() => handleTagClick(tag)}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: selectedTag === tag ? '#2563eb' : '#f3f4f6',
                color: selectedTag === tag ? 'white' : '#374151',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.875rem',
              }}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* 排序选项 */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
        <span style={{ fontWeight: 'bold' }}>排序:</span>
        <button
          onClick={() => setSortBy('latest')}
          style={{
            padding: '0.5rem 1rem',
            backgroundColor: sortBy === 'latest' ? '#2563eb' : 'transparent',
            color: sortBy === 'latest' ? 'white' : '#374151',
            border: '1px solid #e5e7eb',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          最新
        </button>
        <button
          onClick={() => setSortBy('hot')}
          style={{
            padding: '0.5rem 1rem',
            backgroundColor: sortBy === 'hot' ? '#2563eb' : 'transparent',
            color: sortBy === 'hot' ? 'white' : '#374151',
            border: '1px solid #e5e7eb',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          热门
        </button>
        <button
          onClick={() => setSortBy('unanswered')}
          style={{
            padding: '0.5rem 1rem',
            backgroundColor: sortBy === 'unanswered' ? '#2563eb' : 'transparent',
            color: sortBy === 'unanswered' ? 'white' : '#374151',
            border: '1px solid #e5e7eb',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          待回答
        </button>
      </div>

      {/* 加载状态 */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
          加载中...
        </div>
      )}

      {/* 错误提示 */}
      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#fee2e2', color: '#dc2626', borderRadius: '8px', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {/* 问题列表 */}
      {!loading && !error && (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {questions.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
                暂无问题
              </div>
            ) : (
              questions.map((question) => (
                <Link
                  key={question.id}
                  to={`/questions/${question.id}`}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <div
                    style={{
                      backgroundColor: 'white',
                      padding: '1.5rem',
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.1)';
                      e.currentTarget.style.borderColor = '#2563eb';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = 'none';
                      e.currentTarget.style.borderColor = '#e5e7eb';
                    }}
                  >
                    <div style={{ display: 'flex', gap: '1rem' }}>
                      {/* 封面 */}
                      {question.cover && (
                        <img
                          src={question.cover}
                          alt={question.title}
                          style={{
                            width: '120px',
                            height: '80px',
                            objectFit: 'cover',
                            borderRadius: '6px',
                          }}
                        />
                      )}

                      {/* 内容 */}
                      <div style={{ flex: 1 }}>
                        {/* 标题 */}
                        <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.125rem', color: '#111827' }}>
                          {question.title}
                        </h3>

                        {/* 标签 */}
                        {question.tags && question.tags.length > 0 && (
                          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                            {question.tags.map((tag, index) => (
                              <span
                                key={index}
                                style={{
                                  padding: '0.25rem 0.75rem',
                                  backgroundColor: '#eff6ff',
                                  color: '#2563eb',
                                  borderRadius: '4px',
                                  fontSize: '0.75rem',
                                }}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* 元信息 */}
                        <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.875rem', color: '#6b7280' }}>
                          <span>{question.authorName}</span>
                          <span>{formatDate(question.createdAt)}</span>
                          <span>👁 {question.views}</span>
                          <span>💬 {question.answerCount}</span>
                          <span>👍 {question.voteCount}</span>
                          {question.isSolved && (
                            <span style={{ color: '#10b981', fontWeight: 'bold' }}>✓ 已解决</span>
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
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '2rem' }}>
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: page === 1 ? '#f3f4f6' : '#2563eb',
                  color: page === 1 ? '#9ca3af' : 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: page === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                上一页
              </button>

              <span style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center' }}>
                第 {page} / {totalPages} 页
              </span>

              <button
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: page === totalPages ? '#f3f4f6' : '#2563eb',
                  color: page === totalPages ? '#9ca3af' : 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: page === totalPages ? 'not-allowed' : 'pointer',
                }}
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
