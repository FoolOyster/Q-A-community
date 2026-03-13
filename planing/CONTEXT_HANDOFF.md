# CONTEXT HANDOFF

## 1. 项目结构
- 根目录保留产品/设计文档：`PRD.md`、`TECH_DESGIN.md`、`database.md`、`接口.md`
- 后端项目：`backend/`
- 前端项目：`frontend/`

## 2. 后端现状
### 技术栈
- Node.js + Express + MySQL + JWT + bcrypt

### 启动命令
```bash
cd backend
npm.cmd install
npm.cmd run init-db
npm.cmd run optimize-db
npm.cmd start
```

### 数据库补充命令
- 如果使用前端“上传封面（Data URL）”能力，需先执行：
```bash
cd backend
npm.cmd run migrate-cover
```
- 原因：`questions.cover` 已从 `VARCHAR(255)` 改为 `TEXT`

### 已实现接口
- 健康检查：`GET /api/health`
- 认证：
  - `POST /api/auth/register`
  - `POST /api/auth/login`
- 个人中心：
  - `GET /api/me/profile`
  - `GET /api/me/questions`
  - `GET /api/me/answers`
- 问题：
  - `POST /api/questions`
  - `GET /api/questions`
  - `GET /api/questions/:id`
  - `PUT /api/questions/:id`
  - `DELETE /api/questions/:id`
- 回答：
  - `POST /api/questions/:questionId/answers`
  - `GET /api/questions/:questionId/answers`
  - `GET /api/answers/:id`
  - `DELETE /api/answers/:id`
- 采纳：
  - `POST /api/answers/:id/accept`
  - `DELETE /api/answers/:id/accept`
- 点赞：
  - `POST /api/questions/:id/like`
  - `DELETE /api/questions/:id/like`
  - `POST /api/answers/:id/like`
  - `DELETE /api/answers/:id/like`

### 后端业务规则
- 同一个问题允许多个已采纳回答
- 只有问题发起者可以采纳/取消采纳回答
- 回答列表支持分页
- 个人中心统计使用聚合 SQL
- 已加连接池配置和索引优化脚本

### 积分系统
- 发布问题：`-5`
- 回答问题：`+10`
- 回答被采纳：`+30`
- 问题被点赞：`+5`
- 回答被点赞：`+10`
- 取消采纳/取消点赞时会回退积分

### 后端关键文件
- 路由入口：`backend/src/routes/index.js`
- 数据库连接：`backend/src/config/db.js`
- 积分规则：`backend/src/config/points.js`
- 接口文档：`backend/后端接口文档.md`
- OpenAPI：`backend/openapi.yaml`
- Apifox 清单：`backend/Apifox测试清单.md`

## 3. 前端现状
### 技术栈
- React + TypeScript + Vite
- `react-router-dom`
- `axios`
- `react-markdown`
- `rehype-highlight`
- `remark-gfm`

### 启动命令
```bash
cd frontend
npm.cmd install
npm.cmd run dev
```

### 路由
- `/` 首页问题列表
- `/questions/:questionId` 问题详情
- `/questions/ask` 写问题（受保护）
- `/profile` 个人中心（受保护）
- `/login`
- `/register`
- `*` 404

### 已实现页面
#### 认证
- 登录页：已接后端登录
- 注册页：已接后端注册，并自动登录
- `AuthContext` 已实现
- token 存在 `localStorage`
- `axios` 自动带 token
- `ProtectedRoute` / `PublicOnlyRoute` 已实现

#### 首页
- 问题列表已接后端
- 支持分页（10 条/页）
- 支持分类筛选
- 支持搜索
- 点击卡片跳详情
- 有骨架屏和加载过渡

#### 问题详情页
- 已接问题详情
- Markdown 渲染 + 代码高亮
- 显示作者、时间、浏览、点赞
- 支持问题点赞
- 自己的问题显示编辑/删除
- 支持底部提交回答
- 回答列表已接后端，支持分页
- 自己的问题可采纳/取消采纳回答
- 有骨架屏和加载过渡

#### 写问题页
- 已实现真正编辑器页
- 布局：左侧信息卡，右侧编辑区 + 实时预览
- 功能：
  - 标题
  - 分类
  - 标签
  - 封面上传（当前为本地 Data URL）
  - Markdown 实时预览
  - 本地草稿自动保存
  - 编辑模式加载已有问题
  - 发布 / 更新文案区分
- 工具栏支持：
  - 加粗、斜体、链接、图片
  - 标题、引用、无序列表、有序列表、任务列表
  - 行内代码、代码块、分割线
  - 保存草稿、撤销、重做
- 快捷键支持：
  - `Ctrl/Cmd+B`
  - `Ctrl/Cmd+I`
  - `Ctrl/Cmd+K`
  - `Ctrl/Cmd+S`
  - `Ctrl/Cmd+Z`
  - `Ctrl/Cmd+Shift+Z`
  - `Ctrl/Cmd+Shift+H`
  - `Ctrl/Cmd+Shift+Q`
  - `Ctrl/Cmd+Shift+L`
  - `Ctrl/Cmd+Shift+O`
  - `Ctrl/Cmd+Shift+T`
  - `Ctrl/Cmd+Shift+C`
  - `Ctrl/Cmd+Shift+D`
  - `Ctrl/Cmd+Shift+I`

#### 个人中心页
- 已接后端：
  - `/me/profile`
  - `/me/questions`
  - `/me/answers`
- 已实现：
  - 概览 tab
  - 我的问题 tab
  - 我的回答 tab
  - 统计卡片
  - 分页列表

### 前端关键文件
- 路由：`frontend/src/router/index.tsx`
- 认证上下文：`frontend/src/contexts/AuthProvider.tsx`
- 鉴权 Hook：`frontend/src/hooks/useAuth.ts`
- 请求实例：`frontend/src/lib/http.ts`
- 首页：`frontend/src/pages/HomePage.tsx`
- 详情页：`frontend/src/pages/QuestionDetailPage.tsx`
- 写问题页：`frontend/src/pages/AskQuestionPage.tsx`
- 个人中心：`frontend/src/pages/ProfilePage.tsx`
- 全局主题：`frontend/src/index.css`
- 页面样式：`frontend/src/pages/page.css`

## 4. 当前 UI 状态
- 已调整为蓝白主题
- 已增强专业感、卡片质感、导航玻璃感
- 已有骨架屏：
  - 首页
  - 问题详情页
- 大部分按钮/卡片/表单有 200~240ms 过渡动画
- 已兼容 `prefers-reduced-motion`

## 5. 已知问题 / 可继续优化点
### 功能层
- 写问题页“图片”按钮当前插入 Markdown 图片语法，不是上传到后端对象存储
- 编辑问题按钮当前走 `/questions/ask?questionId=...`，但还没有单独的编辑页路由
- 问题详情页目前问题点赞没有“取消点赞”按钮，仅有点赞动作
- 回答区目前没有回答点赞按钮
- 个人中心暂无头像编辑、资料编辑功能

### 工程层
- 前端 build 有 bundle size warning，不是错误，但说明包体偏大
- 未来可做路由懒加载 / 代码分割
- `frontend` 目前样式主要集中在 `page.css`，后续若页面继续增多可拆分

## 6. 建议下一步优先级
1. 给问题详情页补“回答点赞/取消点赞”
2. 给问题详情页补“问题取消点赞”状态联动
3. 给写问题页补“真实图片上传接口”
4. 细化编辑器体验（快捷插入表格、检查清单、代码语言选择）
5. 路由懒加载，优化包体积

## 7. 最近关键提交
- `b1234ba` feat: 完善个人中心页与问题编辑器布局
- `d5afafe` feat: 实现写问题页和封面上传支持
- `19b5471` style: 调整蓝白主题并增加骨架屏过渡
- `44c2d96` style: 提升前端界面专业感与交互动效
- `5d78db1` feat: 实现问题详情页与回答交互
- `d8c64a6` feat: 实现首页问题列表页
- `b2ba5a8` feat: 实现前端用户认证和路由保护
- `8248a66` feat: 新增个人中心接口并优化数据库查询性能

## 8. 新对话建议开场词
可以直接在新对话里贴这句：

> 请先阅读 `planing/CONTEXT_HANDOFF.md`，基于当前问答社区项目继续开发，不要重复初始化项目。
