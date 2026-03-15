# 问答社区 - 前端项目

基于 React + TypeScript + Vite 构建的问答社区前端应用。

## 技术栈

- React 19
- TypeScript
- Vite
- React Router DOM 7
- Axios
- React Markdown
- Rehype Highlight
- Remark GFM

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:5173

### 构建生产版本

```bash
npm run build
```

### Docker 部署

前端镜像采用多阶段构建：

- 第一阶段使用 Node 构建 Vite 产物
- 第二阶段使用 Nginx 托管静态文件
- `/api` 请求会由 Nginx 反向代理到后端容器

通常直接在项目根目录执行：

```bash
docker compose up -d --build
```

生产环境若需要域名和 HTTPS，请在项目根目录执行：

```bash
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

### 预览生产构建

```bash
npm run preview
```

## 当前功能

- 首页问题列表，支持搜索、标签筛选、最新/热门/待回答排序
- 问题详情页，支持回答、评论、点赞、采纳、删除
- 发布问题页，支持 Markdown 编辑、实时预览、标签和封面
- 个人中心，支持统计信息、我的问题、我的回答
- 通知中心，支持未读提醒、通知列表、已读处理
- 积分排行榜，支持总榜 / 日榜切换、分页展示、前三名样式和我的排名
- Navbar 支持最近 5 条通知下拉预览和“查看全部”入口
- 登录、注册、路由鉴权和自动恢复登录状态
- 全局统一弹窗，处理确认、成功、错误等交互提示

## 项目结构

```
frontend/
├── src/
│   ├── contexts/       # React Context（认证等）
│   ├── hooks/          # 自定义 Hooks
│   ├── lib/            # 工具库（axios 实例等）
│   ├── pages/          # 页面组件
│   ├── router/         # 路由配置
│   ├── App.tsx         # 根组件
│   └── main.tsx        # 入口文件
├── public/             # 静态资源
└── package.json
```

## 路由说明

- `/` - 首页问题列表
- `/questions/:questionId` - 问题详情
- `/questions/ask` - 写问题（需登录）
- `/profile` - 个人中心（需登录）
- `/rankings` - 积分排行榜
- `/login` - 登录
- `/register` - 注册
- `*` - 404 页面

## 环境变量

创建 `.env` 文件配置后端 API 地址：

```
VITE_API_BASE_URL=http://localhost:3000/api
```

在 Docker 部署中默认使用：

```
VITE_API_BASE_URL=/api
```

## 开发规范

请参考根目录的 `AGENTS.md` 文件了解完整的开发规范。
