# Apifox 测试清单

本文档用于在 `Apifox` 中快速建立测试请求集合，建议按顺序执行。

## 1. 环境变量

在 `Apifox` 中新建环境，建议配置以下变量：

| 变量名 | 示例值 | 说明 |
| --- | --- | --- |
| `baseUrl` | `http://localhost:3000` | 接口服务地址 |
| `token` | `{{登录后自动赋值}}` | JWT token |
| `questionId` | `1` | 问题 ID |
| `answerId` | `1` | 回答 ID |
| `commentId` | `1` | 评论 ID |

## 2. 公共请求头

需要登录的接口统一加上：

```http
Authorization: Bearer {{token}}
Content-Type: application/json
```

## 3. 接口分组建议

建议在 `Apifox` 中按以下分组创建：

- 健康检查
- 用户认证
- 问题管理
- 回答管理
- 评论管理
- 点赞管理
- 排行榜管理

## 4. 测试顺序

## 4.1 健康检查

### 1）服务状态

- 名称：`服务状态`
- 方法：`GET`
- 地址：`{{baseUrl}}/api/health`
- 预期结果：
  - `success = true`
  - `data.status = "ok"`

## 4.2 用户认证

### 2）用户注册

- 名称：`用户注册`
- 方法：`POST`
- 地址：`{{baseUrl}}/api/auth/register`
- Body：

```json
{
  "username": "testuser01",
  "email": "testuser01@example.com",
  "password": "123456"
}
```

- 断言建议：
  - 状态码为 `201`
  - `success = true`
  - `data.id` 存在

- 创建后操作：
  - 将 `data.id` 保存到环境变量 `commentId`

### 3）用户登录

- 名称：`用户登录`
- 方法：`POST`
- 地址：`{{baseUrl}}/api/auth/login`
- Body：

```json
{
  "username": "testuser01",
  "password": "123456"
}
```

- 断言建议：
  - 状态码为 `200`
  - `success = true`
  - `data.token` 存在

- 登录后操作：
  - 将 `data.token` 保存到环境变量 `token`

## 4.3 问题管理

### 4）创建问题

- 名称：`创建问题`
- 方法：`POST`
- 地址：`{{baseUrl}}/api/questions`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- Body：

```json
{
  "title": "这是一个测试问题",
  "content": "用于测试问题创建接口。",
  "tags": ["Node.js", "Express"],
  "cover": null
}
```

- 断言建议：
  - 状态码为 `201`
  - `success = true`
  - `data.id` 存在

- 创建后操作：
  - 将 `data.id` 保存到环境变量 `questionId`

### 5）获取问题列表

- 名称：`获取问题列表`
- 方法：`GET`
- 地址：`{{baseUrl}}/api/questions?page=1&pageSize=10&sortBy=latest`
- 断言建议：
  - 状态码为 `200`
  - `success = true`
  - `data.list` 为数组

- 建议补充 3 个变体验证：
  - `{{baseUrl}}/api/questions?page=1&pageSize=10&sortBy=hot`
  - `{{baseUrl}}/api/questions?page=1&pageSize=10&sortBy=unanswered&status=unsolved`
  - `{{baseUrl}}/api/questions?page=1&pageSize=10&tag=Node.js`

### 6）获取问题详情

- 名称：`获取问题详情`
- 方法：`GET`
- 地址：`{{baseUrl}}/api/questions/{{questionId}}`
- 断言建议：
  - 状态码为 `200`
  - `data.id = {{questionId}}`

### 7）更新问题

- 名称：`更新问题`
- 方法：`PUT`
- 地址：`{{baseUrl}}/api/questions/{{questionId}}`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- Body：

```json
{
  "title": "这是更新后的测试问题标题",
  "content": "这是更新后的问题内容",
  "tags": ["Node.js", "API"],
  "cover": null
}
```

- 断言建议：
  - 状态码为 `200`
  - `success = true`

## 4.4 回答管理

### 8）创建回答

- 名称：`创建回答`
- 方法：`POST`
- 地址：`{{baseUrl}}/api/questions/{{questionId}}/answers`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- Body：

```json
{
  "content": "这是一个测试回答。"
}
```

- 断言建议：
  - 状态码为 `201`
  - `success = true`
  - `data.id` 存在

- 创建后操作：
  - 将 `data.id` 保存到环境变量 `answerId`

### 9）获取回答列表

- 名称：`获取回答列表`
- 方法：`GET`
- 地址：`{{baseUrl}}/api/questions/{{questionId}}/answers?page=1&pageSize=10&sortBy=latest`
- 断言建议：
  - 状态码为 `200`
  - `success = true`
  - `data.list` 为数组
  - `data.pagination.page = 1`

- 建议补充 4 个变体验证：
  - `{{baseUrl}}/api/questions/{{questionId}}/answers?page=1&pageSize=10&sortBy=latest&sortDirection=asc`
  - `{{baseUrl}}/api/questions/{{questionId}}/answers?page=1&pageSize=10&sortBy=latest&sortDirection=desc`
  - `{{baseUrl}}/api/questions/{{questionId}}/answers?page=1&pageSize=10&sortBy=hot`
  - `{{baseUrl}}/api/questions/{{questionId}}/answers?page=1&pageSize=10&sortBy=acceptedFirst`

### 10）获取回答详情

- 名称：`获取回答详情`
- 方法：`GET`
- 地址：`{{baseUrl}}/api/answers/{{answerId}}`
- 断言建议：
  - 状态码为 `200`
  - `data.id = {{answerId}}`

### 11）采纳回答

- 名称：`采纳回答`
- 方法：`POST`
- 地址：`{{baseUrl}}/api/answers/{{answerId}}/accept`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- 断言建议：
  - 状态码为 `200`
  - `success = true`
  - `message = "采纳回答成功"`
  - `data.isAccepted = true`
  - `data.isSolved = true`

### 12）取消采纳回答

- 名称：`取消采纳回答`
- 方法：`DELETE`
- 地址：`{{baseUrl}}/api/answers/{{answerId}}/accept`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- 断言建议：
  - 状态码为 `200`
  - `success = true`
  - `message = "取消采纳回答成功"`
  - `data.isAccepted = false`

## 4.5 评论管理

### 13）获取回答评论列表

- 名称：`获取回答评论列表`
- 方法：`GET`
- 地址：`{{baseUrl}}/api/answers/{{answerId}}/comments?page=1&pageSize=10`
- 断言建议：
  - 状态码为 `200`
  - `success = true`
  - `data.list` 为数组

### 14）创建回答评论

- 名称：`创建回答评论`
- 方法：`POST`
- 地址：`{{baseUrl}}/api/answers/{{answerId}}/comments`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- Body：

```json
{
  "content": "这是一个测试评论。"
}
```

- 断言建议：
  - 状态码为 `201`
  - `success = true`
  - `data.id` 存在

### 15）删除评论

- 名称：`删除评论`
- 方法：`DELETE`
- 地址：`{{baseUrl}}/api/comments/{{commentId}}`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- 断言建议：
  - 状态码为 `200`
  - `success = true`
  - `message = "评论删除成功"`

## 4.6 点赞管理

### 16）点赞问题

- 名称：`点赞问题`
- 方法：`POST`
- 地址：`{{baseUrl}}/api/questions/{{questionId}}/like`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- 断言建议：
  - 状态码为 `200`
  - `success = true`
  - `message = "点赞成功"`
  - `data.isLiked = true`
  - `data.voteCount` 为数字

### 17）取消问题点赞

- 名称：`取消问题点赞`
- 方法：`DELETE`
- 地址：`{{baseUrl}}/api/questions/{{questionId}}/like`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- 断言建议：
  - 状态码为 `200`
  - `success = true`
  - `message = "取消点赞成功"`
  - `data.isLiked = false`
  - `data.voteCount` 为数字

### 18）点赞回答

- 名称：`点赞回答`
- 方法：`POST`
- 地址：`{{baseUrl}}/api/answers/{{answerId}}/like`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- 断言建议：
  - 状态码为 `200`
  - `success = true`
  - `message = "点赞成功"`
  - `data.isLiked = true`
  - `data.voteCount` 为数字

### 19）取消回答点赞

- 名称：`取消回答点赞`
- 方法：`DELETE`
- 地址：`{{baseUrl}}/api/answers/{{answerId}}/like`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- 断言建议：
  - 状态码为 `200`
  - `success = true`
  - `message = "取消点赞成功"`
  - `data.isLiked = false`
  - `data.voteCount` 为数字

## 4.7 通知管理

### 20）获取通知列表

- 名称：`获取通知列表`
- 方法：`GET`
- 地址：`{{baseUrl}}/api/me/notifications?page=1&pageSize=10`
- 请求头：

```http
Authorization: Bearer {{token}}
```

### 21）获取未读通知数

- 名称：`获取未读通知数`
- 方法：`GET`
- 地址：`{{baseUrl}}/api/me/notifications/unread-count`
- 请求头：

```http
Authorization: Bearer {{token}}
```

### 22）标记单条通知已读

- 名称：`标记单条通知已读`
- 方法：`POST`
- 地址：`{{baseUrl}}/api/notifications/1/read`
- 请求头：

```http
Authorization: Bearer {{token}}
```

### 23）全部通知已读

- 名称：`全部通知已读`
- 方法：`POST`
- 地址：`{{baseUrl}}/api/me/notifications/read-all`
- 请求头：

```http
Authorization: Bearer {{token}}
```

## 4.8 排行榜管理

### 24）获取积分排行榜

- 名称：`获取积分排行榜`
- 方法：`GET`
- 地址：`{{baseUrl}}/api/rankings/points?page=1&pageSize=10`
- 断言建议：
  - 状态码为 `200`
  - `success = true`
  - `data.list` 为数组
  - `data.pagination.page = 1`

- 建议补充 2 个变体验证：
  - 未登录请求，断言 `data.myRank = null`
  - 登录请求，断言 `data.myRank` 为数字或 `null`
  - 当数据量超过 30 个用户时，断言 `data.pagination.total = 30`
  - 日榜请求：`{{baseUrl}}/api/rankings/points?page=1&pageSize=10&type=daily`

## 4.9 清理数据

### 25）删除回答

- 名称：`删除回答`
- 方法：`DELETE`
- 地址：`{{baseUrl}}/api/answers/{{answerId}}`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- 断言建议：
  - 状态码为 `200`
  - `message = "回答删除成功"`

### 26）删除问题

- 名称：`删除问题`
- 方法：`DELETE`
- 地址：`{{baseUrl}}/api/questions/{{questionId}}`
- 请求头：

```http
Authorization: Bearer {{token}}
```

- 断言建议：
  - 状态码为 `200`
  - `message = "问题删除成功"`

## 5. 异常测试建议

建议在 `Apifox` 里再补一组异常用例：

- 注册重复用户名
- 登录错误密码
- 未登录创建问题
- 非作者更新问题
- 非作者删除问题
- 非问题发起者采纳回答
- 非问题发起者取消采纳回答
- 重复点赞问题
- 取消不存在的点赞
- 查询不存在的问题详情
- 查询不存在的回答详情

## 6. 导入建议

### 6.1 导入 OpenAPI

你可以直接将 `backend/openapi.yaml` 导入 `Apifox`：

- Apifox
- 导入项目
- 选择 `OpenAPI/Swagger`
- 导入文件：`backend/openapi.yaml`

### 6.2 再补环境变量

导入后建议手动设置：

- `baseUrl`
- `token`
- `questionId`
- `answerId`

这样后续联调会更顺手。

## 7. 积分联调说明

联调时可以重点关注用户 `points` 字段变化是否符合规则：

| 场景 | 预期积分变化 |
| --- | --- |
| 创建问题 | `-5` |
| 创建回答 | `+10` |
| 采纳回答 | 回答作者 `+30` |
| 取消采纳回答 | 回答作者 `-30` |
| 点赞问题 | 问题作者 `+5` |
| 取消问题点赞 | 问题作者 `-5` |
| 点赞回答 | 回答作者 `+10` |
| 取消回答点赞 | 回答作者 `-10` |

## 8. 个人中心接口测试

### 8.1 获取个人中心信息

- 名称：`获取个人中心信息`
- 方法：`GET`
- 地址：`{{baseUrl}}/api/me/profile`
- 请求头：

```http
Authorization: Bearer {{token}}
```

### 8.2 获取个人问题列表

- 名称：`获取个人问题列表`
- 方法：`GET`
- 地址：`{{baseUrl}}/api/me/questions?page=1&pageSize=10&sortBy=latest`
- 请求头：

```http
Authorization: Bearer {{token}}
```

### 8.3 获取个人回答列表

- 名称：`获取个人回答列表`
- 方法：`GET`
- 地址：`{{baseUrl}}/api/me/answers?page=1&pageSize=10&sortBy=latest`
- 请求头：

```http
Authorization: Bearer {{token}}
```

## 9. 数据库性能优化

建议在本地数据库初始化后执行一次：

- 进入 `backend/` 目录后执行：`npm.cmd run optimize-db`
- 该脚本会补充排行榜所需的 `users(points, created_at, id)` 复合索引
- 若要启用日榜，请先执行：`npm.cmd run migrate-point-records`
