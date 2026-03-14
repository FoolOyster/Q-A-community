# 问答社区前端项目

基于 React + TypeScript + Vite 构建的问答社区前端应用。

## 技术栈

- **框架**: React 19 + TypeScript
- **构建工具**: Vite 8
- **路由**: React Router DOM 7
- **HTTP 客户端**: Axios
- **Markdown 渲染**: react-markdown + rehype-highlight + remark-gfm
- **样式**: 原生 CSS（蓝白主题）

## 功能特性

### 已实现功能

✅ **用户认证**
- 用户注册和登录
- JWT Token 认证
- 路由保护（ProtectedRoute）
- 自动登录状态恢复

✅ **首页**
- 问题列表展示
- 分页加载（10条/页）
- 分类筛选
- 关键词搜索
- 骨架屏加载

✅ **问题详情页**
- Markdown 内容渲染
- 代码高亮显示
- 问题点赞功能
- 回答列表（支持分页）
- 发布回答
- 采纳/取消采纳回答
- 编辑/删除自己的问题

✅ **写问题页**
- Markdown 实时编辑器
- 实时预览
- 封面上传（Data URL）
- 标签管理
- 本地草稿自动保存
- 丰富的工具栏和快捷键

✅ **个人中心**
- 用户资料展示
- 积分统计
- 我的问题列表
- 我的回答列表
- 数据统计卡片

## 项目结构

```
frontend/
├── src/
│   ├── assets/          # 静态资源
│   ├── components/      # 可复用组件
│   │   ├── ProtectedRoute.tsx
│   │   ├── PublicOnlyRoute.tsx
│   │   ├── QuestionCard.tsx
│   │   ├── AnswerCard.tsx
│   │   └── MarkdownContent.tsx
│   ├── contexts/        # React Context
│   │   ├── AuthContext.ts
│   │   └── AuthProvider.tsx
│   ├── hooks/           # 自定义 Hooks
│   │   └── useAuth.ts
│   ├── layouts/         # 布局组件
│   │   ├── MainLayout.tsx
│   │   └── AuthLayout.tsx
│   ├── lib/             # 工具库
│   │   └── http.ts      # Axios 实例
│   ├── pages/           # 页面组件
│   │   ├── HomePage.tsx
│   │   ├── QuestionDetailPage.tsx
│   │   ├── AskQuestionPage.tsx
│   │   ├── ProfilePage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   └── NotFoundPage.tsx
│   ├── router/          # 路由配置
│   │   └── index.tsx
│   ├── types/           # TypeScript 类型定义
│   │   ├── auth.ts
│   │   └── question.ts
│   ├── utils/           # 工具函数
│   │   └── auth.ts      # Token 管理
│   ├── index.css        # 全局样式
│   └── main.tsx         # 应用入口
├── .env                 # 环境变量
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 快速开始

### 1. 安装依赖

```bash
npm.cmd install
```

### 2. 配置环境变量

项目已包含 `.env` 文件，默认配置：

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

### 3. 启动开发服务器

```bash
npm.cmd run dev
```

访问 http://localhost:5173

### 4. 构建生产版本

```bash
npm.cmd run build
```

### 5. 预览生产构建

```bash
npm.cmd run preview
```

## 路由说明

| 路径 | 页面 | 是否需要登录 |
|------|------|-------------|
| `/` | 首页问题列表 | 否 |
| `/questions/:questionId` | 问题详情 | 否 |
| `/questions/ask` | 写问题 | 是 |
| `/profile` | 个人中心 | 是 |
| `/login` | 登录 | 否（已登录自动跳转） |
| `/register` | 注册 | 否（已登录自动跳转） |
| `*` | 404 页面 | 否 |

## 认证机制

### Token 存储
- Token 存储在 `localStorage`，key 为 `qa-community-token`
- 登录成功后自动保存 token
- 退出登录时清除 token

### 请求拦截
- Axios 请求拦截器自动在请求头添加 `Authorization: Bearer <token>`
- 无需手动处理认证头

### 路由保护
- `ProtectedRoute`: 保护需要登录的页面，未登录自动跳转到登录页
- `PublicOnlyRoute`: 保护登录/注册页，已登录自动跳转到个人中心

## UI 设计

### 主题风格
- 蓝白相间的明亮主题
- 专业的设计感
- 流畅的动画效果（200-240ms 过渡）
- 兼容 `prefers-reduced-motion`

### 响应式设计
- 桌面端：最大宽度 1200px 居中
- 平板端：自适应布局
- 移动端：完全响应式

### 加载状态
- 骨架屏（首页、详情页）
- Loading 提示
- 空状态提示

## 后端接口

后端接口文档位于：
- `../backend/后端接口文档.md`
- `../backend/openapi.yaml`

后端服务地址：`http://localhost:3000`

## 开发规范

详见根目录 `AGENTS.md` 文件。

## 已知问题

1. 图片上传当前使用 Data URL，未接入真实对象存储
2. 问题详情页缺少"取消点赞"按钮
3. 回答区缺少点赞/取消点赞按钮
4. 个人中心暂无资料编辑功能
5. Bundle size 较大，建议后续做路由懒加载优化

## 下一步计划

1. 补充回答点赞/取消点赞功能
2. 补充问题取消点赞功能
3. 接入真实图片上传接口
4. 路由懒加载优化
5. 个人中心资料编辑功能
