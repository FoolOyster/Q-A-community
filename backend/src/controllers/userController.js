const {
  getUserProfileOverview,
  listUserQuestions,
  listUserAnswers,
} = require('../models/userModel');

async function getMyProfileHandler(req, res, next) {
  try {
    const profile = await getUserProfileOverview(req.user.userId);

    if (!profile) {
      return res.status(404).json({
        success: false,
        data: null,
        message: '用户不存在',
      });
    }

    return res.json({
      success: true,
      data: profile,
      message: '获取个人中心信息成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function listMyQuestionsHandler(req, res, next) {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 10, 1), 50);

    const result = await listUserQuestions(req.user.userId, {
      page,
      pageSize,
      status: req.query.status || 'all',
      sortBy: req.query.sortBy || 'latest',
    });

    return res.json({
      success: true,
      data: {
        list: result.list,
        pagination: {
          page,
          pageSize,
          total: result.total,
        },
      },
      message: '获取个人问题列表成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function listMyAnswersHandler(req, res, next) {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 10, 1), 50);

    const result = await listUserAnswers(req.user.userId, {
      page,
      pageSize,
      sortBy: req.query.sortBy || 'latest',
    });

    return res.json({
      success: true,
      data: {
        list: result.list,
        pagination: {
          page,
          pageSize,
          total: result.total,
        },
      },
      message: '获取个人回答列表成功',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getMyProfileHandler,
  listMyQuestionsHandler,
  listMyAnswersHandler,
};
