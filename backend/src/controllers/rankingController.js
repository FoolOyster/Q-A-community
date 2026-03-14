const { listPointsRanking, getUserRankingPosition } = require('../models/rankingModel');

function normalizeRankingType(type) {
  return type === 'daily' ? 'daily' : 'total';
}

async function listPointsRankingHandler(req, res, next) {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 10, 1), 20);
    const type = normalizeRankingType(req.query.type);
    const result = await listPointsRanking({ page, pageSize, type });
    const maxPage = Math.max(Math.ceil(result.total / pageSize), 1);
    let myRank = null;

    if (req.user?.userId) {
      myRank = await getUserRankingPosition(req.user.userId, type);
    }

    return res.json({
      success: true,
      data: {
        list: result.list,
        myRank,
        type,
        pagination: {
          page: Math.min(page, maxPage),
          pageSize,
          total: result.total,
        },
      },
      message: '获取积分排行榜成功',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listPointsRankingHandler,
};
