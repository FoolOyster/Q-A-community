const express = require('express');
const authRoutes = require('./authRoutes');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    data: null,
    message: '问答社区后端接口服务',
  });
});

router.use('/auth', authRoutes);

module.exports = router;
