# 任务计划

## 任务目标
- 维护并持续迭代“问答社区”全栈项目
- 保持前后端分离结构清晰：`backend/` 与 `frontend/`
- 将历史对话中的关键决策、实现结果、待办项固化为可恢复上下文

## 当前阶段
- 状态：进行中
- 当前主线：在既有前后端能力上继续补功能、补体验、补工程化
- 最近一次整理时间：`2026-03-14`

## 阶段拆分
| 阶段 | 内容 | 状态 |
| --- | --- | --- |
| 1 | 梳理 PRD、技术设计、数据库与接口文档 | 已完成 |
| 2 | 初始化后端项目与数据库脚本 | 已完成 |
| 3 | 实现认证、问题、回答、点赞、采纳、积分后端逻辑 | 已完成 |
| 4 | 拆分独立后端目录到 `backend/` | 已完成 |
| 5 | 初始化前端项目与基础路由 | 已完成 |
| 6 | 实现前端认证、首页、问题详情、写问题页 | 已完成 |
| 7 | 实现个人中心页与 Markdown 编辑器增强 | 已完成 |
| 8 | 输出后端接口文档、OpenAPI、Apifox 清单 | 已完成 |
| 9 | 使用 file-based planning 固化上下文 | 已完成 |
| 10 | 后续功能迭代与体验优化 | 进行中 |

## 当前项目结构
- 根目录：产品文档、技术文档、数据库文档、历史接口草稿
- `backend/`：Node.js + Express + MySQL 后端
- `frontend/`：React + TypeScript + Vite 前端
- `planing/CONTEXT_HANDOFF.md`：面向新会话的高密度交接摘要
- `planing/task_plan.md` / `planing/findings.md` / `planing/progress.md`：文件化工作记忆

## 已完成主线
- 后端：认证、问题 CRUD、回答增删查、点赞、采纳、积分、个人中心统计
- 前端：认证、首页、问题详情、写问题页、个人中心页
- 文档：后端接口文档、OpenAPI、Apifox 测试清单、上下文交接文档
- UI：蓝白主题、骨架屏、加载过渡、响应式与动画优化

## 当前待办优先级
1. 问题详情页补“回答点赞 / 取消点赞”交互
2. 问题详情页补“问题取消点赞”状态联动
3. 写问题页接入真实图片上传，而非仅本地 Data URL
4. 前端做路由懒加载与包体优化
5. 个人中心补资料编辑能力

## 关键运行命令
### 后端
```bash
cd backend
npm.cmd install
npm.cmd run init-db
npm.cmd run optimize-db
npm.cmd run migrate-cover
npm.cmd start
```

### 前端
```bash
cd frontend
npm.cmd install
npm.cmd run dev
```

## 风险与约束
- 需持续遵守根目录 `AGENTS.md`
- 亮色、蓝白、专业化 UI 是明确偏好
- 交互动效要流畅，同时兼容 `prefers-reduced-motion`
- 需要登录的页面必须通过路由保护与 JWT 认证
- 每次有意义修改后要执行 `git commit`

## 错误记录
| 错误 | 阶段 | 处理 |
| --- | --- | --- |
| `Invalid name: 问答社区` | 初始化后端 | 手动创建合法 `package.json` |
| `npm.ps1 cannot be loaded` | PowerShell 执行 npm | 改用 `npm.cmd` |
| `Incorrect arguments to mysqld_stmt_execute` | 问题列表分页 | 调整 `LIMIT/OFFSET` 参数处理 |
| Windows `文件名或扩展名太长` | 大补丁写入 | 改用分文件直接写入 |

## 使用规则
- `task_plan.md` 只记录内部计划、状态、风险，不记录外部不可信网页原文
- 新会话开始时优先阅读本文件，再读 `planing/findings.md` 与 `planing/progress.md`
