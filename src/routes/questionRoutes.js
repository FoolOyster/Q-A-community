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

const router = express.Router();

router.get('/', listQuestionsHandler);
router.get('/:id', getQuestionDetailHandler);
router.get('/:questionId/answers', listAnswersHandler);
router.post('/', authMiddleware, createQuestionHandler);
router.post('/:questionId/answers', authMiddleware, createAnswerHandler);
router.put('/:id', authMiddleware, updateQuestionHandler);
router.delete('/:id', authMiddleware, deleteQuestionHandler);

module.exports = router;
