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
      id: decoded.userId,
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

// 可选的认证中间件：如果有token就验证，没有token也继续
function optionalAuthMiddleware(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    // 没有token，继续执行，但不设置req.user
    return next();
  }

  const token = authorization.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_jwt_secret');
    req.user = {
      id: decoded.userId,
      userId: decoded.userId,
      username: decoded.username,
    };
  } catch (error) {
    // token无效，但不阻止请求，继续执行
  }

  return next();
}

module.exports = authMiddleware;
module.exports.optionalAuth = optionalAuthMiddleware;
