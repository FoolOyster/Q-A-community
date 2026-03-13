const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const {
  getAnswerDetailHandler,
  deleteAnswerHandler,
} = require('../controllers/answerController');

const router = express.Router();

router.get('/:id', getAnswerDetailHandler);
router.delete('/:id', authMiddleware, deleteAnswerHandler);

module.exports = router;
