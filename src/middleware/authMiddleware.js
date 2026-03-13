const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      data: null,
      message: '未登录或 token 无效',
    });
  }

  const token = authorization.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_jwt_secret');
    req.user = {
      userId: decoded.userId,
      username: decoded.username,
    };

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      data: null,
      message: '未登录或 token 无效',
    });
  }
}

module.exports = authMiddleware;
