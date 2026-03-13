# 发现记录

## 文档与上下文资产
- 根目录保留原始需求与设计文档：`PRD.md`、`TECH_DESGIN.md`、`database.md`、`接口.md`
- 已新增 `planing/CONTEXT_HANDOFF.md`，用于新对话快速恢复项目状态
- 已新增 `planing/task_plan.md`、`planing/findings.md`、`planing/progress.md`，用于文件化持久上下文

## 后端实现现状
### 已实现接口
- 认证：注册、登录
- 个人中心：个人资料统计、我的问题列表、我的回答列表
- 问题：创建、列表、详情、更新、删除
- 回答：创建、列表（分页）、详情、删除
- 采纳：采纳回答、取消采纳回答
- 点赞：问题 / 回答 点赞与取消点赞

### 已落地业务规则
- 同一个问题允许多个已采纳回答
- 只有问题发起者可采纳 / 取消采纳回答
- 积分系统已实现，并与提问、回答、采纳、点赞动作联动
- 回答列表支持分页，避免大规模数据一次性加载
- 查询接口返回前端渲染所需完整字段，减少二次补接口

### 数据库与性能实现
- `backend/sql/schema.sql`：基础建表脚本
- `backend/sql/performance-indexes.sql`：性能索引脚本
- `backend/scripts/optimize-db.js`：执行索引优化
- `backend/scripts/migrate-cover-column.js`：将 `questions.cover` 调整为 `TEXT`
- 数据库连接池已配置 `connectionLimit`、`maxIdle`、`idleTimeout`、`connectTimeout`、`keepAlive`
- 个人中心统计与部分高频列表已使用 SQL 聚合查询优化

### 后端文档产物
- `backend/后端接口文档.md`
- `backend/openapi.yaml`
- `backend/Apifox测试清单.md`

## 前端实现现状
### 路由
- `/`
- `/questions/:questionId`
- `/questions/ask`
- `/profile`
- `/login`
- `/register`
- `*`

### 认证体系
- `AuthProvider` + `useAuth` 已实现登录态管理
- token 保存在 `localStorage`
- `axios` 请求实例会自动注入 token
- `ProtectedRoute` / `PublicOnlyRoute` 已实现路由保护

### 页面功能
- 首页：
  - 问题列表
  - 搜索
  - 分类筛选
  - 分页
  - 问题卡片跳转详情
- 问题详情页：
  - Markdown 渲染
  - 代码高亮
  - 问题点赞
  - 回答发布
  - 回答列表分页
  - 采纳 / 取消采纳
- 写问题页：
  - 左侧问题信息卡
  - 右侧编辑区 + 实时预览
  - 增强工具栏
  - 本地自动保存草稿
  - 编辑模式加载已有问题数据
- 个人中心页：
  - 概览
  - 我的问题
  - 我的回答
  - 统计卡片与分页列表

### UI / UX 状态
- 主题已调整为蓝白专业风格
- 首页与问题详情页已接入骨架屏
- 关键交互已有较细腻的加载过渡
- 已兼容 `prefers-reduced-motion`
- 页面遵循亮色、专业、响应式方向

## 关键参考
- 参考项目：`FoolOyster/Personal-Blog-System`
- 已参考其 Markdown 编辑页的布局思想
- 当前实现为基于需求重构后的自有版本，不是直接照搬

## 当前明确待优化点
- 问题详情页尚未补“回答点赞 / 取消点赞”UI
- 问题详情页尚未补“问题取消点赞”状态联动
- 写问题页图片能力仍停留在 Markdown 语法插入与封面 Data URL
- 前端构建存在 bundle size warning，后续应做懒加载 / 分包
- 样式集中在 `frontend/src/pages/page.css`，后续可按页面拆分
