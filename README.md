# 问答社区

一个基于 React + Node.js + MySQL 的全栈问答社区项目，支持问题发布、回答、点赞、采纳等功能。

## 功能特性

### 核心功能
- ✅ 用户注册和登录（JWT 认证）
- ✅ 发布问题（支持 Markdown、标签、封面）
- ✅ 回答问题（支持 Markdown）
- ✅ 回答评论（纯文本，分页加载）
- ✅ 站内通知（新回答通知、未读提醒、通知中心）
- ✅ 点赞/取消点赞（问题和回答）
- ✅ 采纳回答（支持多答案采纳）
- ✅ 个人中心（统计数据、我的问题、我的回答）
- ✅ 积分排行榜（总榜 / 日榜、我的名次、分页）
- ✅ 积分系统（发布问题 -5、发布回答 +10、被采纳 +30、获赞自动结算）

### 技术亮点
- 🎨 统一的蓝白主题设计
- ✨ 流畅的动画效果
- 💬 统一的项目内弹窗交互，替代浏览器默认同步弹窗
- 📱 响应式布局（适配移动端）
- 🔒 JWT 认证 + bcrypt 密码加密
- 🚀 浏览量防重复机制（60秒冷却）
- 💾 数据库事务保证数据一致性
- 📝 Markdown 编辑器（实时预览、代码高亮）

## 技术栈

### 前端
- React 19 + TypeScript
- Vite 8.0
- React Router DOM v7
- Axios
- react-markdown + remark-gfm + rehype-highlight

### 后端
- Node.js + Express 5.2
- MySQL 8.0 + mysql2
- JWT (jsonwebtoken)
- bcrypt

## 快速开始

### 环境要求
- Node.js >= 18
- MySQL >= 8.0

### 1. 克隆项目
```bash
git clone <repository-url>
cd 问答社区
```

### Docker 一键部署

如果本机已安装 Docker 和 Docker Compose，可以直接执行：

```bash
docker compose up -d --build
```

启动完成后访问：

- 前端：`http://localhost:5173`
- 后端健康检查：`http://localhost:3000/api/health`

默认说明：

- MySQL 端口：`3306`
- 后端容器会自动等待数据库启动、自动初始化表结构、执行迁移并优化索引
- 前端通过 Nginx 反向代理 `/api` 到后端，无需手动改接口地址

常用命令：

```bash
docker compose logs -f
docker compose down
docker compose down -v
```

### 生产环境 Docker 部署

生产环境建议使用专用变量文件和增强编排：

```bash
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

生产方案包含：

- `.env.docker`：生产环境专用变量模板
- `docker-compose.prod.yml`：生产环境覆盖编排
- Caddy 自动 HTTPS 与域名反向代理
- MySQL 自动逻辑备份服务

关键文件：

- [/.env.docker](/e:/CODE/问答社区/.env.docker)
- [/docker-compose.prod.yml](/e:/CODE/问答社区/docker-compose.prod.yml)
- [/deploy/caddy/Caddyfile](/e:/CODE/问答社区/deploy/caddy/Caddyfile)
- [/deploy/backup/backup.sh](/e:/CODE/问答社区/deploy/backup/backup.sh)

使用说明：

- 将 `.env.docker` 中的 `APP_DOMAIN` 改成真实域名
- 将 `MYSQL_ROOT_PASSWORD`、`DB_PASSWORD`、`JWT_SECRET` 改成强密码
- 确保域名已解析到部署服务器公网 IP
- 确保服务器已放行 `80` 和 `443` 端口

启动后访问：

- 网站首页：`https://你的域名`
- 健康检查：`https://你的域名/api/health`

备份说明：

- 备份文件默认输出到项目根目录 [backups/mysql](/e:/CODE/问答社区/backups/mysql)
- 默认每 24 小时备份一次
- 默认保留 7 天
- 可通过 `.env.docker` 中的 `BACKUP_INTERVAL_HOURS`、`BACKUP_RETENTION_DAYS` 调整

### 2. 配置数据库
创建 MySQL 数据库：
```sql
CREATE DATABASE qa_community CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. 配置后端
```bash
cd backend
npm install

# 复制环境变量配置文件
cp .env.example .env

# 编辑 .env 文件，配置数据库连接信息
# DB_HOST=localhost
# DB_USER=root
# DB_PASSWORD=your_password
# DB_NAME=qa_community
# JWT_SECRET=your_jwt_secret
# PORT=3000

# 初始化数据库表
npm run init-db

# 启动后端服务
npm start
```

后端服务将在 http://localhost:3000 启动

### 4. 配置前端
```bash
cd frontend
npm install

# 启动前端开发服务器
npm run dev
```

前端服务将在 http://localhost:5173 启动

### 5. 访问应用
打开浏览器访问 http://localhost:5173

默认测试账号：
- 用户名：testuser
- 密码：123456

## 项目结构

```
问答社区/
├── backend/                 # 后端项目
│   ├── src/
│   │   ├── config/         # 配置文件
│   │   ├── controllers/    # 控制器
│   │   ├── middleware/     # 中间件
│   │   ├── models/         # 数据模型
│   │   ├── routes/         # 路由
│   │   └── app.js          # 应用入口
│   ├── scripts/            # 数据库脚本
│   └── package.json
├── frontend/               # 前端项目
│   ├── src/
│   │   ├── components/    # 公共组件
│   │   ├── contexts/      # React Context
│   │   ├── hooks/         # 自定义 Hooks
│   │   ├── lib/           # 工具库
│   │   ├── pages/         # 页面组件
│   │   ├── router/        # 路由配置
│   │   ├── services/      # API 服务
│   │   └── types/         # TypeScript 类型
│   └── package.json
├── PRD.md                  # 产品需求文档
├── TECH_DESGIN.md          # 技术设计文档
├── 接口.md                 # API 接口文档
└── database.md             # 数据库设计文档
```

## API 接口

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录

### 问题接口
- `GET /api/questions` - 获取问题列表
- `GET /api/questions/:id` - 获取问题详情
- `POST /api/questions` - 创建问题
- `PUT /api/questions/:id` - 更新问题
- `DELETE /api/questions/:id` - 删除问题
- `POST /api/questions/:id/like` - 点赞问题
- `DELETE /api/questions/:id/like` - 取消点赞问题

### 回答接口
- `GET /api/questions/:questionId/answers` - 获取回答列表
- `GET /api/answers/:id` - 获取回答详情
- `POST /api/questions/:questionId/answers` - 创建回答
- `DELETE /api/answers/:id` - 删除回答
- `POST /api/answers/:id/accept` - 采纳回答
- `DELETE /api/answers/:id/accept` - 取消采纳回答
- `POST /api/answers/:id/like` - 点赞回答
- `DELETE /api/answers/:id/like` - 取消点赞回答

### 评论接口
- `GET /api/answers/:answerId/comments` - 获取回答评论列表
- `POST /api/answers/:answerId/comments` - 创建回答评论
- `DELETE /api/comments/:id` - 删除评论

### 个人中心接口
- `GET /api/me/profile` - 获取个人信息
- `GET /api/me/questions` - 获取我的问题列表
- `GET /api/me/answers` - 获取我的回答列表

### 排行榜接口
- `GET /api/rankings/points` - 获取积分排行榜（支持总榜 / 日榜）

### 通知接口
- `GET /api/me/notifications` - 获取我的通知列表
- `GET /api/me/notifications/unread-count` - 获取未读通知数
- `POST /api/notifications/:id/read` - 标记单条通知已读
- `POST /api/me/notifications/read-all` - 全部通知已读

详细接口文档请查看 [接口.md](./接口.md)

## 功能截图

### 首页
- 问题列表展示
- 支持搜索、标签筛选、排序

### 问题详情页
- 问题内容展示（Markdown 渲染）
- 回答列表
- 点赞、采纳功能

### 发布问题页
- Markdown 编辑器
- 实时预览
- 标签管理
- 封面上传

### 个人中心
- 用户信息展示
- 统计卡片（提问、回答、获赞、浏览、被采纳）
- 我的问题列表
- 我的回答列表

### 积分排行榜
- 展示用户总榜和日榜排名
- 最多只展示前 30 名用户
- 登录用户显示“我的排名”
- 榜单分页加载，前 3 名特殊样式
- 日榜只统计用户当天正向获得的积分

## 开发说明

### 数据库迁移
```bash
cd backend
npm run migrate-cover  # 添加 cover 字段
npm run migrate-comments # 添加评论表和评论计数
npm run migrate-notifications # 添加通知表
npm run migrate-point-records # 添加积分流水表
npm run optimize-db    # 优化数据库
```

### Docker 部署文件

- 根目录 [docker-compose.yml](/e:/CODE/问答社区/docker-compose.yml)
- 生产覆盖编排 [docker-compose.prod.yml](/e:/CODE/问答社区/docker-compose.prod.yml)
- 后端镜像 [backend/Dockerfile](/e:/CODE/问答社区/backend/Dockerfile)
- 后端启动脚本 [backend/scripts/docker-entrypoint.sh](/e:/CODE/问答社区/backend/scripts/docker-entrypoint.sh)
- 前端镜像 [frontend/Dockerfile](/e:/CODE/问答社区/frontend/Dockerfile)
- 前端 Nginx 配置 [frontend/nginx/default.conf](/e:/CODE/问答社区/frontend/nginx/default.conf)

### 代码规范
- 前端使用 TypeScript 严格模式
- 后端使用 ESLint 规范
- Git 提交信息遵循 Conventional Commits

### 已知问题
- 浏览量统计使用内存缓存，服务器重启后会丢失
- 文件上传功能尚未实现（封面图、头像）

### 待改进功能
- [ ] 文件上传（封面图、头像）
- [ ] 搜索优化（全文搜索）
- [ ] 缓存机制（Redis）
- [ ] 单元测试和集成测试

## 相关文档

- [PRD.md](./PRD.md) - 产品需求文档
- [TECH_DESGIN.md](./TECH_DESGIN.md) - 技术设计文档
- [接口.md](./接口.md) - API 接口文档
- [database.md](./database.md) - 数据库设计文档
- [backend/后端接口文档.md](./backend/后端接口文档.md) - 后端详细接口文档
- [backend/openapi.yaml](./backend/openapi.yaml) - OpenAPI 规范
- [backend/Apifox测试清单.md](./backend/Apifox测试清单.md) - API 测试清单

## 贡献指南

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

## 联系方式

如有问题，请提交 Issue 或联系项目维护者。
