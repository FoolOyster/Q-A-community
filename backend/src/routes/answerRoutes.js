const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { optionalAuth } = require('../middleware/authMiddleware');
const {
  getAnswerDetailHandler,
  acceptAnswerHandler,
  unacceptAnswerHandler,
  deleteAnswerHandler,
} = require('../controllers/answerController');
const {
  likeAnswerHandler,
  unlikeAnswerHandler,
} = require('../controllers/voteController');

const router = express.Router();

router.get('/:id', optionalAuth, getAnswerDetailHandler);
router.post('/:id/accept', authMiddleware, acceptAnswerHandler);
router.delete('/:id/accept', authMiddleware, unacceptAnswerHandler);
router.post('/:id/like', authMiddleware, likeAnswerHandler);
router.delete('/:id/like', authMiddleware, unlikeAnswerHandler);
router.delete('/:id', authMiddleware, deleteAnswerHandler);

module.exports = router;
