const { getQuestionById } = require('../models/questionModel');
const {
  createAnswer,
  listAnswersByQuestionId,
  getAnswerById,
  acceptAnswer,
  unacceptAnswer,
  deleteAnswer,
} = require('../models/answerModel');

function validateAnswerContent(content) {
  if (!content || !String(content).trim()) {
    return '回答内容不能为空';
  }

  return null;
}

function normalizeAnswerSortParams(sortBy, sortDirection) {
  const safeSortBy = ['latest', 'hot', 'acceptedFirst'].includes(sortBy) ? sortBy : 'latest';
  const safeSortDirection = sortDirection === 'asc' ? 'asc' : 'desc';

  return {
    sortBy: safeSortBy,
    sortDirection: safeSortDirection,
  };
}

async function createAnswerHandler(req, res, next) {
  try {
    const questionId = Number(req.params.questionId);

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

    const content = req.body.content;
    const validationError = validateAnswerContent(content);

    if (validationError) {
      return res.status(400).json({
        success: false,
        data: null,
        message: validationError,
      });
    }

    const answerId = await createAnswer({
      content: String(content).trim(),
      questionId,
      authorId: req.user.id || req.user.userId,
      authorName: req.user.username,
    });

    return res.status(201).json({
      success: true,
      data: {
        id: answerId,
      },
      message: '回答创建成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function listAnswersHandler(req, res, next) {
  try {
    const questionId = Number(req.params.questionId);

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

    const page = Math.max(Number(req.query.page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 10, 1), 10);
    const userId = req.user ? req.user.id : null;
    const { sortBy, sortDirection } = normalizeAnswerSortParams(
      req.query.sortBy,
      req.query.sortDirection
    );

    const result = await listAnswersByQuestionId(questionId, {
      sortBy,
      sortDirection,
      page,
      pageSize,
      userId,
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
      message: '获取回答列表成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function getAnswerDetailHandler(req, res, next) {
  try {
    const answerId = Number(req.params.id);

    if (!answerId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: '回答 ID 不合法',
      });
    }

    const userId = req.user ? req.user.id : null;
    const answer = await getAnswerById(answerId, userId);

    if (!answer) {
      return res.status(404).json({
        success: false,
        data: null,
        message: '回答不存在',
      });
    }

    return res.json({
      success: true,
      data: answer,
      message: '获取回答详情成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function acceptAnswerHandler(req, res, next) {
  try {
    const answerId = Number(req.params.id);

    if (!answerId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: '回答 ID 不合法',
      });
    }

    const answer = await getAnswerById(answerId);

    if (!answer) {
      return res.status(404).json({
        success: false,
        data: null,
        message: '回答不存在',
      });
    }

    const question = await getQuestionById(answer.questionId);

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
        message: '只有问题发起者才能采纳回答',
      });
    }

    await acceptAnswer(answerId);

    return res.json({
      success: true,
      data: {
        answerId,
        questionId: question.id,
        isAccepted: true,
        isSolved: true,
      },
      message: '采纳回答成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function unacceptAnswerHandler(req, res, next) {
  try {
    const answerId = Number(req.params.id);

    if (!answerId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: '回答 ID 不合法',
      });
    }

    const answer = await getAnswerById(answerId);

    if (!answer) {
      return res.status(404).json({
        success: false,
        data: null,
        message: '回答不存在',
      });
    }

    const question = await getQuestionById(answer.questionId);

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
        message: '只有问题发起者才能取消采纳回答',
      });
    }

    await unacceptAnswer(answerId);
    const updatedQuestion = await getQuestionById(question.id);

    return res.json({
      success: true,
      data: {
        answerId,
        questionId: question.id,
        isAccepted: false,
        isSolved: Boolean(updatedQuestion?.isSolved),
      },
      message: '取消采纳回答成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteAnswerHandler(req, res, next) {
  try {
    const answerId = Number(req.params.id);

    if (!answerId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: '回答 ID 不合法',
      });
    }

    const answer = await getAnswerById(answerId);

    if (!answer) {
      return res.status(404).json({
        success: false,
        data: null,
        message: '回答不存在',
      });
    }

    if (answer.authorId !== req.user.userId) {
      return res.status(403).json({
        success: false,
        data: null,
        message: '无权限删除该回答',
      });
    }

    await deleteAnswer(answer);

    return res.json({
      success: true,
      data: null,
      message: '回答删除成功',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createAnswerHandler,
  listAnswersHandler,
  getAnswerDetailHandler,
  acceptAnswerHandler,
  unacceptAnswerHandler,
  deleteAnswerHandler,
};
