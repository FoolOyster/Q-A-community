const {
  createQuestion,
  getQuestionById,
  incrementQuestionViews,
  updateQuestion,
  deleteQuestion,
  listQuestions,
} = require('../models/questionModel');

const TITLE_MAX_LENGTH = 200;
const MAX_TAGS_COUNT = 5;

function validateQuestionPayload(payload, isUpdate = false) {
  const { title, content, tags } = payload;

  if (!isUpdate || title !== undefined) {
    if (!title || !String(title).trim()) {
      return '标题不能为空';
    }

    if (String(title).trim().length > TITLE_MAX_LENGTH) {
      return '标题长度不能超过 200 个字符';
    }
  }

  if (!isUpdate || content !== undefined) {
    if (!content || !String(content).trim()) {
      return '内容不能为空';
    }
  }

  if (tags !== undefined) {
    if (!Array.isArray(tags)) {
      return 'tags 必须为数组';
    }

    if (tags.length > MAX_TAGS_COUNT) {
      return '标签数量不能超过 5 个';
    }
  }

  return null;
}

async function createQuestionHandler(req, res, next) {
  try {
    const { title, content, tags = [], cover } = req.body;
    const validationError = validateQuestionPayload({ title, content, tags });

    if (validationError) {
      return res.status(400).json({
        success: false,
        data: null,
        message: validationError,
      });
    }

    const questionId = await createQuestion({
      title: String(title).trim(),
      content: String(content).trim(),
      tags,
      cover,
      authorId: req.user.userId,
    });

    return res.status(201).json({
      success: true,
      data: {
        id: questionId,
      },
      message: '问题创建成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function listQuestionsHandler(req, res, next) {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 10, 1), 50);

    const result = await listQuestions({
      page,
      pageSize,
      keyword: req.query.keyword,
      tag: req.query.tag,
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
      message: '获取问题列表成功',
    });
  } catch (error) {
    return next(error);
  }
}

// 存储最近的浏览记录，防止短时间内重复计数
// 格式: { 'questionId:userId/ip': timestamp }
const recentViews = new Map();
const VIEW_COOLDOWN = 60000; // 60秒内同一用户/IP不重复计数

async function getQuestionDetailHandler(req, res, next) {
  try {
    const questionId = Number(req.params.id);

    if (!questionId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: '问题 ID 不合法',
      });
    }

    // 获取当前用户ID（如果已登录）
    const userId = req.user ? req.user.id : null;
    const question = await getQuestionById(questionId, userId);

    if (!question) {
      return res.status(404).json({
        success: false,
        data: null,
        message: '问题不存在',
      });
    }

    // 防止重复计数：使用用户ID或IP地址作为标识
    const viewerIdentifier = userId || req.ip || req.connection.remoteAddress;
    const viewKey = `${questionId}:${viewerIdentifier}`;
    const now = Date.now();
    const lastViewTime = recentViews.get(viewKey);

    // 如果距离上次浏览超过冷却时间，则增加浏览量
    if (!lastViewTime || now - lastViewTime > VIEW_COOLDOWN) {
      await incrementQuestionViews(questionId);
      recentViews.set(viewKey, now);

      // 清理过期的记录（超过冷却时间的记录）
      for (const [key, timestamp] of recentViews.entries()) {
        if (now - timestamp > VIEW_COOLDOWN) {
          recentViews.delete(key);
        }
      }

      // 重新获取更新后的问题数据
      const updatedQuestion = await getQuestionById(questionId, userId);
      return res.json({
        success: true,
        data: updatedQuestion,
        message: '获取问题详情成功',
      });
    }

    // 在冷却时间内，直接返回当前数据，不增加浏览量
    return res.json({
      success: true,
      data: question,
      message: '获取问题详情成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function updateQuestionHandler(req, res, next) {
  try {
    const questionId = Number(req.params.id);

    if (!questionId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: '问题 ID 不合法',
      });
    }

    const question = await getQuestionById(questionId);

    if (!question) {
      return res.status(404).json({
        success: false,
        data: null,
        message: '问题不存在',
      });
    }

    if (question.authorId !== req.user.userId) {
      return res.status(403).json({
        success: false,
        data: null,
        message: '无权限编辑该问题',
      });
    }

    const payload = {};

    if (req.body.title !== undefined) {
      payload.title = String(req.body.title).trim();
    }

    if (req.body.content !== undefined) {
      payload.content = String(req.body.content).trim();
    }

    if (req.body.tags !== undefined) {
      payload.tags = req.body.tags;
    }

    if (req.body.cover !== undefined) {
      payload.cover = req.body.cover;
    }

    const validationError = validateQuestionPayload(payload, true);

    if (validationError) {
      return res.status(400).json({
        success: false,
        data: null,
        message: validationError,
      });
    }

    const updated = await updateQuestion(questionId, payload);

    if (!updated) {
      return res.status(400).json({
        success: false,
        data: null,
        message: '未提供可更新字段',
      });
    }

    return res.json({
      success: true,
      data: {
        id: questionId,
      },
      message: '问题更新成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteQuestionHandler(req, res, next) {
  try {
    const questionId = Number(req.params.id);

    if (!questionId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: '问题 ID 不合法',
      });
    }

    const question = await getQuestionById(questionId);

    if (!question) {
      return res.status(404).json({
        success: false,
        data: null,
        message: '问题不存在',
      });
    }

    if (question.authorId !== req.user.userId) {
      return res.status(403).json({
        success: false,
        data: null,
        message: '无权限删除该问题',
      });
    }

    await deleteQuestion(questionId);

    return res.json({
      success: true,
      data: null,
      message: '问题删除成功',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createQuestionHandler,
  listQuestionsHandler,
  getQuestionDetailHandler,
  updateQuestionHandler,
  deleteQuestionHandler,
};
