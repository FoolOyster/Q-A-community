# 问答社区数据库设计

## users 表
- `id`：用户 ID
- `username`：用户名
- `email`：邮箱
- `password`：密码哈希
- `avatar`：头像地址，可为空
- `points`：用户积分
- `created_at`：创建时间
- 索引：`(points, created_at, id)`，用于积分排行榜排序和名次计算

## questions 表
- `id`：问题 ID
- `title`：标题
- `content`：问题内容，Markdown 格式
- `tags`：标签，JSON 数组
- `cover`：封面图地址，可为空
- `author_id`：提问者 ID
- `views`：浏览次数
- `answer_count`：回答数量
- `votes`：点赞数
- `is_solved`：是否已解决
- `created_at`：创建时间
- `updated_at`：更新时间

## answers 表
- `id`：回答 ID
- `content`：回答内容，Markdown 格式
- `question_id`：所属问题 ID
- `author_id`：回答者 ID
- `votes`：点赞数
- `comment_count`：评论数
- `is_accepted`：是否被采纳
- `created_at`：创建时间
- `updated_at`：更新时间

## comments 表
- `id`：评论 ID
- `answer_id`：所属回答 ID
- `author_id`：评论作者 ID
- `content`：评论内容，纯文本，最长 500 字符
- `created_at`：创建时间
- `updated_at`：更新时间

## point_records 表
- `id`：积分流水 ID
- `user_id`：积分所属用户 ID
- `delta`：积分变化值，可正可负
- `created_at`：积分变化时间
- 索引：`(user_id, created_at)`、`(created_at, user_id, delta)`，用于用户积分流水查询和日榜聚合

## votes 表
- `id`：点赞记录 ID
- `user_id`：点赞用户 ID
- `target_type`：点赞目标类型，`question` 或 `answer`
- `target_id`：被点赞目标 ID
- `created_at`：创建时间

## 补充说明
- `votes` 表使用 `(user_id, target_type, target_id)` 唯一索引限制同一用户对同一目标只能点赞一次
- 问题和回答的点赞数分别冗余在 `questions.votes`、`answers.votes`
- 回答评论数冗余在 `answers.comment_count`
- 问题解决状态由 `questions.is_solved` 表示，只要存在至少一个已采纳回答即可视为已解决
- 积分排行榜按 `points DESC, created_at ASC, id ASC` 排序
- 日榜按用户当天正向获得积分总和排序，不统计当天扣减积分
