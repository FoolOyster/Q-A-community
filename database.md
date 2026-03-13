# 问答社区数据库设计

## 用户表(user)
- id,username,email,password,avator
- points: 积分
- created_at

## 问题表(questions)
- id,title,content(Markdown)
- tags:标签(json数组)
- author_id:提问者ID
- views:浏览次数
- answer_count:问答数
- votes:点赞数
- is_solved:是否已解决
- created_at,updated_at

## 回答表(answers)
- id,content(Markdown)
- question_id:问题ID
- auther_id:回答者ID
- votes:点赞数
- is_accpted:是否被采纳
- created_at,updated_at

## 点赞表(votes)
- id,user_id,target_type(question/answer)
- target_id:目标ID
- created_id