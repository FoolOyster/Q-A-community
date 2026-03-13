# 问答社区项目结构

当前仓库已按前后端分离方式整理：

- `backend/`：Node.js + Express 后端项目
- `frontend/`：React + TypeScript + Vite 前端项目
- `PRD.md`：产品需求文档
- `TECH_DESGIN.md`：技术设计概要
- `database.md`：数据库设计说明
- `接口.md`：原始接口整理文档

## 后端启动

进入后端目录执行：

```bash
cd backend
npm.cmd install
npm.cmd run init-db
npm.cmd run optimize-db
npm.cmd start
```

## 后端相关文档

- `backend/后端接口文档.md`
- `backend/openapi.yaml`
- `backend/Apifox测试清单.md`

## 前端启动

进入前端目录执行：

```bash
cd frontend
npm.cmd install
npm.cmd run dev
```
