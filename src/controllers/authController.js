const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const {
  findUserByUsername,
  findUserByEmail,
  createUser,
  findUserById,
} = require('../models/userModel');

const USERNAME_MIN_LENGTH = 3;
const USERNAME_MAX_LENGTH = 20;
const PASSWORD_MIN_LENGTH = 6;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildUserResponse(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    points: user.points,
    createdAt: user.created_at,
  };
}

function validateRegisterParams(username, email, password) {
  if (!username || !email || !password) {
    return 'username、email、password 为必填项';
  }

  if (username.length < USERNAME_MIN_LENGTH || username.length > USERNAME_MAX_LENGTH) {
    return '用户名长度需在 3-20 个字符之间';
  }

  if (!EMAIL_REGEX.test(email)) {
    return '邮箱格式不正确';
  }

  if (password.length < PASSWORD_MIN_LENGTH) {
    return '密码长度不能少于 6 位';
  }

  return null;
}

async function register(req, res, next) {
  try {
    const { username, email, password } = req.body;
    const validationError = validateRegisterParams(username, email, password);

    if (validationError) {
      return res.status(400).json({
        success: false,
        data: null,
        message: validationError,
      });
    }

    const [existingUsername, existingEmail] = await Promise.all([
      findUserByUsername(username),
      findUserByEmail(email),
    ]);

    if (existingUsername) {
      return res.status(409).json({
        success: false,
        data: null,
        message: '用户名已存在',
      });
    }

    if (existingEmail) {
      return res.status(409).json({
        success: false,
        data: null,
        message: '邮箱已存在',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = await createUser({
      username,
      email,
      password: hashedPassword,
    });

    return res.status(201).json({
      success: true,
      data: {
        id: userId,
      },
      message: '注册成功',
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'username、password 为必填项',
      });
    }

    const user = await findUserByUsername(username);

    if (!user) {
      return res.status(401).json({
        success: false,
        data: null,
        message: '用户名或密码错误',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        data: null,
        message: '用户名或密码错误',
      });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        username: user.username,
      },
      process.env.JWT_SECRET || 'default_jwt_secret',
      {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      }
    );

    const currentUser = await findUserById(user.id);

    return res.json({
      success: true,
      data: {
        token,
        user: buildUserResponse(currentUser || user),
      },
      message: '登录成功',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
};
