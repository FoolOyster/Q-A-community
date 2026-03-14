const { getAnswerById } = require('../models/answerModel');
const {
  listCommentsByAnswerId,
  createComment,
  getCommentById,
  deleteComment,
} = require('../models/commentModel');

const COMMENT_MAX_LENGTH = 500;

function validateCommentContent(content) {
  if (!content || !String(content).trim()) {
    return '评论内容不能为空';
  }

  if (String(content).trim().length > COMMENT_MAX_LENGTH) {
    return '评论内容不能超过 500 个字符';
  }

  return null;
}

async function listCommentsHandler(req, res, next) {
  try {
    const answerId = Number(req.params.answerId);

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

    const page = Math.max(Number(req.query.page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 10, 1), 10);
    const result = await listCommentsByAnswerId(answerId, { page, pageSize });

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
      message: '获取评论列表成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function createCommentHandler(req, res, next) {
  try {
    const answerId = Number(req.params.answerId);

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

    const content = req.body.content;
    const validationError = validateCommentContent(content);

    if (validationError) {
      return res.status(400).json({
        success: false,
        data: null,
        message: validationError,
      });
    }

    const commentId = await createComment({
      answerId,
      authorId: req.user.id || req.user.userId,
      content: String(content).trim(),
    });

    return res.status(201).json({
      success: true,
      data: {
        id: commentId,
      },
      message: '评论创建成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteCommentHandler(req, res, next) {
  try {
    const commentId = Number(req.params.id);

    if (!commentId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: '评论 ID 不合法',
      });
    }

    const comment = await getCommentById(commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        data: null,
        message: '评论不存在',
      });
    }

    if (comment.authorId !== req.user.userId) {
      return res.status(403).json({
        success: false,
        data: null,
        message: '无权限删除该评论',
      });
    }

    await deleteComment(comment);

    return res.json({
      success: true,
      data: null,
      message: '评论删除成功',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listCommentsHandler,
  createCommentHandler,
  deleteCommentHandler,
};
