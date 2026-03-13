const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const {
  createQuestionHandler,
  listQuestionsHandler,
  getQuestionDetailHandler,
  updateQuestionHandler,
  deleteQuestionHandler,
} = require('../controllers/questionController');

const router = express.Router();

router.get('/', listQuestionsHandler);
router.get('/:id', getQuestionDetailHandler);
router.post('/', authMiddleware, createQuestionHandler);
router.put('/:id', authMiddleware, updateQuestionHandler);
router.delete('/:id', authMiddleware, deleteQuestionHandler);

module.exports = router;
