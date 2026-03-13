const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const {
  createQuestionHandler,
  listQuestionsHandler,
  getQuestionDetailHandler,
  updateQuestionHandler,
  deleteQuestionHandler,
} = require('../controllers/questionController');
const {
  createAnswerHandler,
  listAnswersHandler,
} = require('../controllers/answerController');
const {
  likeQuestionHandler,
  unlikeQuestionHandler,
} = require('../controllers/voteController');

const router = express.Router();

router.get('/', listQuestionsHandler);
router.get('/:id', getQuestionDetailHandler);
router.get('/:questionId/answers', listAnswersHandler);
router.post('/', authMiddleware, createQuestionHandler);
router.post('/:questionId/answers', authMiddleware, createAnswerHandler);
router.post('/:id/like', authMiddleware, likeQuestionHandler);
router.put('/:id', authMiddleware, updateQuestionHandler);
router.delete('/:id/like', authMiddleware, unlikeQuestionHandler);
router.delete('/:id', authMiddleware, deleteQuestionHandler);

module.exports = router;
