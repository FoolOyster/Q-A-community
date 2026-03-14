# 问答社区 - 前端项目

基于 React + TypeScript + Vite 构建的问答社区前端应用。

## 技术栈

- React 18
- TypeScript
- Vite
- React Router DOM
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

### 预览生产构建

```bash
npm run preview
```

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
- `/login` - 登录
- `/register` - 注册
- `*` - 404 页面

## 环境变量

创建 `.env` 文件配置后端 API 地址：

```
VITE_API_BASE_URL=http://localhost:3000/api
```

## 开发规范

请参考根目录的 `AGENTS.md` 文件了解完整的开发规范。
