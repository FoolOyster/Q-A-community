const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const {
  getMyProfileHandler,
  listMyQuestionsHandler,
  listMyAnswersHandler,
} = require('../controllers/userController');

const router = express.Router();

router.get('/me/profile', authMiddleware, getMyProfileHandler);
router.get('/me/questions', authMiddleware, listMyQuestionsHandler);
router.get('/me/answers', authMiddleware, listMyAnswersHandler);

module.exports = router;
