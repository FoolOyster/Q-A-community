const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { listPointsRankingHandler } = require('../controllers/rankingController');

const router = express.Router();

router.get('/rankings/points', authMiddleware.optionalAuth, listPointsRankingHandler);

module.exports = router;
