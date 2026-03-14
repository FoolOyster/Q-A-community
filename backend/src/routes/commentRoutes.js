const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { optionalAuth } = require('../middleware/authMiddleware');
const {
  listCommentsHandler,
  createCommentHandler,
  deleteCommentHandler,
} = require('../controllers/commentController');

const router = express.Router();

router.get('/answers/:answerId/comments', optionalAuth, listCommentsHandler);
router.post('/answers/:answerId/comments', authMiddleware, createCommentHandler);
router.delete('/comments/:id', authMiddleware, deleteCommentHandler);

module.exports = router;
