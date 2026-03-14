const { listPointsRanking, getUserPointsRank } = require('../models/rankingModel');

async function listPointsRankingHandler(req, res, next) {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 10, 1), 20);
    const result = await listPointsRanking({ page, pageSize });
    const maxPage = Math.max(Math.ceil(result.total / pageSize), 1);
    let myRank = null;

    if (req.user?.userId) {
      myRank = await getUserPointsRank(req.user.userId);
    }

    return res.json({
      success: true,
      data: {
        list: result.list,
        myRank,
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
