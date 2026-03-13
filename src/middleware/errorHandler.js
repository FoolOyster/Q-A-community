function errorHandler(error, req, res, next) {
  console.error(error);

  res.status(error.status || 500).json({
    success: false,
    data: null,
    message: error.message || '服务器内部错误',
  });
}

module.exports = errorHandler;
