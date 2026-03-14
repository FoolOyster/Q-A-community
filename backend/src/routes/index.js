const express = require('express');
const authRoutes = require('./authRoutes');
const questionRoutes = require('./questionRoutes');
const answerRoutes = require('./answerRoutes');
const commentRoutes = require('./commentRoutes');
const notificationRoutes = require('./notificationRoutes');
const rankingRoutes = require('./rankingRoutes');
const userRoutes = require('./userRoutes');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    data: null,
    message: '问答社区后端接口服务',
  });
});

router.use('/auth', authRoutes);
router.use('/', userRoutes);
router.use('/', notificationRoutes);
router.use('/', rankingRoutes);
router.use('/questions', questionRoutes);
router.use('/answers', answerRoutes);
router.use('/', commentRoutes);

module.exports = router;
