import { useEffect, useMemo, useState } from 'react';
import { rankingApi } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import type { RankingUser } from '../types';
import './RankingsPage.css';

const PAGE_SIZE = 10;
type RankingType = 'total' | 'daily';

function RankingsPage() {
  const { isAuthenticated } = useAuth();
  const [list, setList] = useState<RankingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [rankingType, setRankingType] = useState<RankingType>('total');

  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  useEffect(() => {
    const loadRanking = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await rankingApi.getPointsRanking({
          page,
          pageSize: PAGE_SIZE,
          type: rankingType,
        });
        const rankingData = response.data.data;
        setList(rankingData.list);
        setTotal(rankingData.pagination.total);
        setMyRank(rankingData.myRank);
      } catch (err: any) {
        setError(err.response?.data?.message || '加载积分排行榜失败');
      } finally {
        setLoading(false);
      }
    };

    loadRanking();
  }, [page, rankingType]);

  const topThreeUsers = useMemo(() => list.slice(0, 3), [list]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN');
  };

  const handleChangeRankingType = (type: RankingType) => {
    setRankingType(type);
    setPage(1);
  };

  const getRankBadgeText = (rank: number) => {
    if (rank === 1) {
      return 'TOP 1';
    }

    if (rank === 2) {
      return 'TOP 2';
    }

    if (rank === 3) {
      return 'TOP 3';
    }

    return `NO.${rank}`;
  };

  if (loading) {
    return <div className="loading-state">加载中...</div>;
  }

  return (
    <div className="rankings-container">
      <section className="rankings-hero">
        <div>
          <h1 className="rankings-title">积分排行榜</h1>
          <p className="rankings-subtitle">
            {rankingType === 'total'
              ? '展示社区用户总积分排名，积分相同时按注册时间和用户 ID 排序。'
              : '展示用户当天获得积分的日榜排名，仅统计当日正向增加的积分。'}
          </p>
          <div className="rankings-switcher" role="tablist" aria-label="排行榜类型">
            <button
              type="button"
              className={`rankings-switcher-button ${rankingType === 'total' ? 'active' : ''}`}
              onClick={() => handleChangeRankingType('total')}
            >
              总榜
            </button>
            <button
              type="button"
              className={`rankings-switcher-button ${rankingType === 'daily' ? 'active' : ''}`}
              onClick={() => handleChangeRankingType('daily')}
            >
              日榜
            </button>
          </div>
        </div>
        {isAuthenticated && (
          <div className="rankings-my-rank-card">
            <span className="rankings-my-rank-label">我的排名</span>
            <strong className="rankings-my-rank-value">{myRank ? `第 ${myRank} 名` : '暂未上榜'}</strong>
          </div>
        )}
      </section>

      {error && <div className="error-state">{error}</div>}

      {page === 1 && topThreeUsers.length > 0 && (
        <section className="rankings-top-grid">
          {topThreeUsers.map((user) => (
            <article key={user.id} className={`ranking-podium-card rank-${user.rank}`}>
              <span className="ranking-podium-badge">{getRankBadgeText(user.rank)}</span>
              <div className="ranking-avatar">{user.username.slice(0, 1).toUpperCase()}</div>
              <h2 className="ranking-name">{user.username}</h2>
              <p className="ranking-points">
                {user.points} {rankingType === 'daily' ? '今日积分' : '积分'}
              </p>
              <p className="ranking-meta">注册于 {formatDate(user.createdAt)}</p>
            </article>
          ))}
        </section>
      )}

      {list.length === 0 ? (
        <div className="empty-state">暂无排行榜数据</div>
      ) : (
        <section className="rankings-list-section">
          <div className="rankings-list-header">
            <span>排名</span>
            <span>用户</span>
            <span>{rankingType === 'daily' ? '今日积分' : '积分'}</span>
            <span>注册时间</span>
          </div>

          <div className="rankings-list">
            {list.map((user) => (
              <article key={user.id} className={`ranking-row ${user.rank <= 3 ? 'highlight' : ''}`}>
                <div className="ranking-rank">{user.rank}</div>
                <div className="ranking-user">
                  <div className="ranking-user-avatar">{user.username.slice(0, 1).toUpperCase()}</div>
                  <div className="ranking-user-info">
                    <strong>{user.username}</strong>
                    {myRank === user.rank && isAuthenticated && <span className="ranking-self-tag">我</span>}
                  </div>
                </div>
                <div className="ranking-score">{user.points}</div>
                <div className="ranking-date">{formatDate(user.createdAt)}</div>
              </article>
            ))}
          </div>
        </section>
      )}

      {total > PAGE_SIZE && (
        <div className="rankings-pagination">
          <button
            type="button"
            className="rankings-page-button"
            onClick={() => setPage((current) => Math.max(current - 1, 1))}
            disabled={page === 1}
          >
            上一页
          </button>
          <span className="rankings-page-info">
            第 {page} / {totalPages} 页
          </span>
          <button
            type="button"
            className="rankings-page-button"
            onClick={() => setPage((current) => Math.min(current + 1, totalPages))}
            disabled={page === totalPages}
          >
            下一页
          </button>
        </div>
      )}

      <p className="rankings-footnote">
        仅展示前 30 名用户。{rankingType === 'daily' ? '日榜只统计用户当天正向获得的积分。' : ''}
      </p>
    </div>
  );
}

export default RankingsPage;
