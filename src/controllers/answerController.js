const { getQuestionById } = require('../models/questionModel');
const {
  createAnswer,
  listAnswersByQuestionId,
  getAnswerById,
  deleteAnswer,
} = require('../models/answerModel');

function validateAnswerContent(content) {
  if (!content || !String(content).trim()) {
    return '回答内容不能为空';
  }

  return null;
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
      authorId: req.user.userId,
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

    const list = await listAnswersByQuestionId(questionId, {
      sortBy: req.query.sortBy || 'latest',
    });

    return res.json({
      success: true,
      data: list,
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

    const answer = await getAnswerById(answerId);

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
  deleteAnswerHandler,
};
