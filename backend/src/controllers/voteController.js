const { getQuestionById } = require('../models/questionModel');
const { getAnswerById } = require('../models/answerModel');
const { findVote, createVote, removeVote, getVoteSummary } = require('../models/voteModel');

async function likeQuestionHandler(req, res, next) {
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

    const userId = req.user.id || req.user.userId;
    const existingVote = await findVote(userId, 'question', questionId);

    if (existingVote) {
      return res.status(409).json({
        success: false,
        data: null,
        message: '你已经点过赞了',
      });
    }

    await createVote(userId, 'question', questionId);
    const voteSummary = await getVoteSummary('question', questionId, userId);

    return res.json({
      success: true,
      data: {
        targetId: questionId,
        targetType: 'question',
        isLiked: voteSummary?.isLiked ?? true,
        voteCount: voteSummary?.voteCount ?? question.voteCount + 1,
      },
      message: '点赞成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function unlikeQuestionHandler(req, res, next) {
  try {
    const questionId = Number(req.params.id);

    if (!questionId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: '问题 ID 不合法',
      });
    }

    const userId = req.user.id || req.user.userId;
    const existingVote = await findVote(userId, 'question', questionId);

    if (!existingVote) {
      return res.status(404).json({
        success: false,
        data: null,
        message: '点赞记录不存在',
      });
    }

    await removeVote(userId, 'question', questionId);
    const voteSummary = await getVoteSummary('question', questionId, userId);

    return res.json({
      success: true,
      data: {
        targetId: questionId,
        targetType: 'question',
        isLiked: voteSummary?.isLiked ?? false,
        voteCount: voteSummary?.voteCount ?? 0,
      },
      message: '取消点赞成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function likeAnswerHandler(req, res, next) {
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

    const userId = req.user.id || req.user.userId;
    const existingVote = await findVote(userId, 'answer', answerId);

    if (existingVote) {
      return res.status(409).json({
        success: false,
        data: null,
        message: '你已经点过赞了',
      });
    }

    await createVote(userId, 'answer', answerId);
    const voteSummary = await getVoteSummary('answer', answerId, userId);

    return res.json({
      success: true,
      data: {
        targetId: answerId,
        targetType: 'answer',
        isLiked: voteSummary?.isLiked ?? true,
        voteCount: voteSummary?.voteCount ?? answer.voteCount + 1,
      },
      message: '点赞成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function unlikeAnswerHandler(req, res, next) {
  try {
    const answerId = Number(req.params.id);

    if (!answerId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: '回答 ID 不合法',
      });
    }

    const userId = req.user.id || req.user.userId;
    const existingVote = await findVote(userId, 'answer', answerId);

    if (!existingVote) {
      return res.status(404).json({
        success: false,
        data: null,
        message: '点赞记录不存在',
      });
    }

    await removeVote(userId, 'answer', answerId);
    const voteSummary = await getVoteSummary('answer', answerId, userId);

    return res.json({
      success: true,
      data: {
        targetId: answerId,
        targetType: 'answer',
        isLiked: voteSummary?.isLiked ?? false,
        voteCount: voteSummary?.voteCount ?? 0,
      },
      message: '取消点赞成功',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  likeQuestionHandler,
  unlikeQuestionHandler,
  likeAnswerHandler,
  unlikeAnswerHandler,
};
