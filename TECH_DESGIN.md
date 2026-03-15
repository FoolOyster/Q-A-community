# 问答社区 技术设计

## 技术栈

### 前端
- **框架**：React 19 + TypeScript
- **构建工具**：Vite 8.0
- **路由**：React Router DOM v7
- **HTTP 客户端**：Axios
- **Markdown 渲染**：react-markdown + remark-gfm + rehype-highlight
- **代码高亮**：highlight.js
- **状态管理**：React Context API (AuthContext)
- **样式**：CSS Modules + 自定义 CSS

### 后端
- **运行时**：Node.js
- **框架**：Express 5.2
- **数据库**：MySQL 8.0
- **数据库驱动**：mysql2
- **认证**：JWT (jsonwebtoken)
- **密码加密**：bcrypt
- **环境变量**：dotenv
- **跨域**：cors

## 项目结构

### 前端目录结构
```
frontend/
├── src/
│   ├── components/        # 公共组件
│   │   ├── Layout.tsx     # 布局组件
│   │   └── Navbar.tsx     # 导航栏
│   ├── contexts/          # React Context
│   │   ├── AuthContext.tsx # 认证上下文
│   │   └── DialogContext.tsx # 全局弹窗上下文
│   ├── hooks/             # 自定义 Hooks
│   │   └── useAuth.ts     # 认证 Hook
│   ├── lib/               # 工具库
│   │   └── http.ts        # Axios 封装
│   ├── pages/             # 页面组件
│   │   ├── HomePage.tsx           # 首页
│   │   ├── QuestionDetailPage.tsx # 问题详情页
│   │   ├── AskQuestionPage.tsx    # 发布/编辑问题页
│   │   ├── ProfilePage.tsx        # 个人中心页
│   │   ├── RankingsPage.tsx       # 积分排行榜页
│   │   ├── LoginPage.tsx          # 登录页
│   │   ├── RegisterPage.tsx       # 注册页
│   │   └── NotFoundPage.tsx       # 404 页面
│   ├── router/            # 路由配置
│   │   └── index.tsx      # 路由定义
│   ├── services/          # API 服务
│   │   └── api.ts         # API 接口封装
│   ├── types/             # TypeScript 类型定义
│   │   └── index.ts       # 类型定义
│   ├── App.tsx            # 应用根组件
│   └── main.tsx           # 应用入口
```

### 后端目录结构
```
backend/
├── src/
│   ├── config/            # 配置文件
│   │   ├── db.js          # 数据库连接
│   │   └── points.js      # 积分规则
│   ├── controllers/       # 控制器
│   │   ├── authController.js      # 认证控制器
│   │   ├── questionController.js  # 问题控制器
│   │   ├── answerController.js    # 回答控制器
│   │   ├── voteController.js      # 点赞控制器
│   │   ├── userController.js      # 用户控制器
│   │   └── rankingController.js   # 排行榜控制器
│   ├── middleware/        # 中间件
│   │   └── authMiddleware.js      # 认证中间件
│   ├── models/            # 数据模型
│   │   ├── userModel.js           # 用户模型
│   │   ├── questionModel.js       # 问题模型
│   │   ├── answerModel.js         # 回答模型
│   │   ├── voteModel.js           # 点赞模型
│   │   └── rankingModel.js        # 排行榜模型
│   ├── routes/            # 路由
│   │   ├── authRoutes.js          # 认证路由
│   │   ├── questionRoutes.js      # 问题路由
│   │   ├── answerRoutes.js        # 回答路由
│   │   ├── commentRoutes.js       # 评论路由
│   │   ├── notificationRoutes.js  # 通知路由
│   │   ├── userRoutes.js          # 用户路由
│   │   └── rankingRoutes.js       # 排行榜路由
│   └── app.js             # 应用入口
├── scripts/               # 脚本
│   ├── init-db.js         # 数据库初始化
│   └── migrate-cover-column.js # 数据库迁移
└── .env                   # 环境变量
```

## 核心功能实现

### 认证系统
- JWT Token 认证，有效期 7 天
- 密码使用 bcrypt 加密（10 轮）
- 支持必需认证和可选认证两种中间件
- 前端使用 localStorage 存储 token
- Axios 拦截器自动添加 Authorization 头

### 点赞系统
- 使用 votes 表统一管理问题和回答的点赞
- target_type 字段区分点赞类型（question/answer）
- 数据库唯一索引防止重复点赞
- 前端实时显示点赞状态（isLiked 字段）
- 支持点赞和取消点赞操作

### 浏览量统计
- 60秒冷却机制防止重复计数
- 基于用户ID（已登录）或IP地址（未登录）识别
- 使用内存 Map 存储最近浏览记录
- 自动清理过期记录，防止内存泄漏

### 积分系统
- 发布问题：-5 积分
- 发布回答：+10 积分
- 回答被采纳：+30 积分
- 取消采纳：-30 积分
- 问题被点赞：+5 积分
- 取消问题点赞：-5 积分
- 回答被点赞：+10 积分
- 取消回答点赞：-10 积分
- 使用数据库事务保证积分操作的原子性
- 使用 `point_records` 表记录每次积分变动，为日榜统计提供数据基础

### 评论系统
- 支持对回答发表评论，评论内容使用纯文本存储
- 评论列表按回答维度分页加载，默认每页 10 条
- answers 表冗余 comment_count 字段，减少高频 COUNT 查询
- comments 表使用 answer_id + created_at 索引优化列表查询

### 通知系统
- 有新回答时自动通知提问者
- notifications 表存储通知内容、关联问题、关联回答和已读状态
- 创建回答与创建通知放在同一事务中，保证业务一致性
- Navbar 仅拉取未读通知数，通知页分页加载完整列表
- 点击通知后自动标记已读并跳转问题详情页

### Markdown 编辑器
- 支持实时预览
- 代码高亮（highlight.js）
- GFM 扩展（表格、删除线、任务列表等）
- 键盘快捷键（Ctrl+B 加粗、Ctrl+I 斜体、Ctrl+K 链接、Ctrl+S 保存）
- 工具栏快捷按钮

### 个人中心
- 用户信息展示（头像、用户名、邮箱、积分）
- 统计卡片（提问数、回答数、获赞数、浏览数、被采纳数）
- 我的问题列表（支持分页）
- 我的回答列表（支持分页）
- 标签页切换

### 积分排行榜
- 提供公开访问的积分榜页面 `/rankings`
- 榜单支持总榜和日榜两种模式
- 总榜按总积分倒序，日榜按当天正向获得积分倒序
- 积分相同时按注册时间、用户 ID 保持稳定排序
- 接口支持分页，登录状态额外返回 `myRank`
- `users(points, created_at, id)` 复合索引支撑排序与名次查询
- `point_records(created_at, user_id, delta)` 索引支撑日榜聚合

## 数据库设计

### users 表
- id, username, email, password, avatar, points, created_at
- 排行榜索引：`(points, created_at, id)`

### questions 表
- id, title, content, tags (JSON), cover, author_id, views, answer_count, votes, is_solved, created_at, updated_at

### answers 表
- id, question_id, content, author_id, votes, comment_count, is_accepted, created_at, updated_at

### comments 表
- id, answer_id, content, author_id, created_at, updated_at

### notifications 表
- id, user_id, actor_id, type, title, content, related_question_id, related_answer_id, is_read, read_at, created_at

### point_records 表
- id, user_id, delta, created_at

### votes 表
- id, user_id, target_type (question/answer), target_id, created_at
- 唯一索引：(user_id, target_type, target_id)

## 性能优化

### 前端优化
- 路由懒加载
- 组件按需渲染
- 防抖和节流
- CSS 动画使用 GPU 加速
- 图片懒加载

### 统一弹窗
- 使用 `DialogContext` 提供全局 `showAlert` / `showConfirm`
- 替代浏览器默认 `alert()` 和 `window.confirm()`
- 统一处理成功、失败、警告和确认操作的视觉样式
- 弹窗挂载在应用根部，页面通过 Hook 调用

### 后端优化
- 数据库连接池（最大 10 个连接）
- SQL 查询优化（使用索引、避免 N+1 查询）
- 浏览量防重复机制（内存缓存）
- 分页查询限制（最大 50 条/页）
- 问题列表支持按创建时间、点赞热度、未解决状态排序，并支持标签筛选
- 排行榜查询按积分分页，并通过复合索引降低排序与名次查询成本
- 日榜查询基于积分流水表按日聚合，只统计当天正向积分

## 安全措施

### 认证安全
- JWT Token 签名验证
- 密码 bcrypt 加密
- Token 过期时间限制

### 输入验证
- 前后端双重验证
- SQL 注入防护（参数化查询）
- XSS 防护（React 自动转义）
- CSRF 防护（JWT Token）

### 权限控制
- 问题和回答的编辑/删除权限验证
- 采纳回答权限验证（仅问题作者）
- 点赞权限验证（需登录）

## 部署说明

### 环境要求
- Node.js >= 18
- MySQL >= 8.0
- Docker >= 24
- Docker Compose >= 2

### 环境变量配置
```env
# 数据库配置
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=qa_community

# JWT 配置
JWT_SECRET=your_jwt_secret

# 服务器配置
PORT=3000
```

### 启动命令
```bash
# 后端
cd backend
npm install
npm run init-db  # 初始化数据库
npm start

# 前端
cd frontend
npm install
npm run dev
```

### Docker 一键部署

- 根目录提供 `docker-compose.yml` 统一编排前端、后端和 MySQL
- 后端镜像启动时会自动等待数据库、执行初始化、迁移和索引优化
- 前端镜像使用多阶段构建，最终由 Nginx 托管静态资源并反向代理 `/api`
- 一键启动命令：

```bash
docker compose up -d --build
```

### 生产部署增强

- 使用 `.env.docker` 管理生产环境域名、密钥、数据库口令和备份策略
- 使用 `docker-compose.prod.yml` 关闭开发期端口暴露，增加 HTTPS 反向代理与自动备份服务
- 使用 Caddy 处理域名证书申请和 `80/443` 流量入口
- 使用独立 `mysql-backup` 服务定时执行 `mysqldump` 并保留最近若干天备份

生产部署命令：

```bash
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

## 已知问题和改进方向

### 已修复
- ✅ 浏览量重复计数问题（60秒冷却机制）
- ✅ 获赞数显示错误（字符串拼接问题）
- ✅ 点赞状态不更新（isLiked 字段支持）

### 待改进
- 文件上传功能（封面图、头像）
- 搜索优化（全文搜索）
- 缓存机制（Redis）
- 日志系统
- 单元测试和集成测试
