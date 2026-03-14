CREATE DATABASE IF NOT EXISTS `qa_community`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `qa_community`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  `username` VARCHAR(50) NOT NULL COMMENT '用户名',
  `email` VARCHAR(100) NOT NULL COMMENT '邮箱',
  `password` VARCHAR(255) NOT NULL COMMENT '密码哈希',
  `avatar` VARCHAR(255) DEFAULT NULL COMMENT '头像地址',
  `points` INT NOT NULL DEFAULT 0 COMMENT '积分',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_username` (`username`),
  UNIQUE KEY `uk_users_email` (`email`),
  KEY `idx_users_points_created_at_id` (`points`, `created_at`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

CREATE TABLE IF NOT EXISTS `questions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '问题ID',
  `title` VARCHAR(200) NOT NULL COMMENT '标题',
  `content` TEXT NOT NULL COMMENT '问题内容（Markdown）',
  `tags` JSON DEFAULT NULL COMMENT '标签JSON数组',
  `cover` TEXT DEFAULT NULL COMMENT '封面图地址',
  `author_id` BIGINT UNSIGNED NOT NULL COMMENT '提问者ID',
  `views` INT NOT NULL DEFAULT 0 COMMENT '浏览次数',
  `answer_count` INT NOT NULL DEFAULT 0 COMMENT '回答数量',
  `votes` INT NOT NULL DEFAULT 0 COMMENT '点赞数',
  `is_solved` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否已解决',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_questions_author_id` (`author_id`),
  KEY `idx_questions_created_at` (`created_at`),
  KEY `idx_questions_is_solved` (`is_solved`),
  CONSTRAINT `fk_questions_author_id` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='问题表';

CREATE TABLE IF NOT EXISTS `answers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '回答ID',
  `content` TEXT NOT NULL COMMENT '回答内容（Markdown）',
  `question_id` BIGINT UNSIGNED NOT NULL COMMENT '问题ID',
  `author_id` BIGINT UNSIGNED NOT NULL COMMENT '回答者ID',
  `votes` INT NOT NULL DEFAULT 0 COMMENT '点赞数',
  `comment_count` INT NOT NULL DEFAULT 0 COMMENT '评论数',
  `is_accepted` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否被采纳',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_answers_question_id` (`question_id`),
  KEY `idx_answers_author_id` (`author_id`),
  KEY `idx_answers_is_accepted` (`is_accepted`),
  KEY `idx_answers_question_created_at` (`question_id`, `created_at`),
  KEY `idx_answers_question_votes_created_at` (`question_id`, `votes`, `created_at`),
  KEY `idx_answers_question_accepted_votes_created_at` (`question_id`, `is_accepted`, `votes`, `created_at`),
  CONSTRAINT `fk_answers_question_id` FOREIGN KEY (`question_id`) REFERENCES `questions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_answers_author_id` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='回答表';

CREATE TABLE IF NOT EXISTS `comments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '评论ID',
  `answer_id` BIGINT UNSIGNED NOT NULL COMMENT '所属回答ID',
  `author_id` BIGINT UNSIGNED NOT NULL COMMENT '评论作者ID',
  `content` VARCHAR(500) NOT NULL COMMENT '评论内容',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_comments_answer_id` (`answer_id`),
  KEY `idx_comments_author_id` (`author_id`),
  KEY `idx_comments_answer_created_at` (`answer_id`, `created_at`),
  KEY `idx_comments_author_created_at` (`author_id`, `created_at`),
  CONSTRAINT `fk_comments_answer_id` FOREIGN KEY (`answer_id`) REFERENCES `answers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_comments_author_id` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评论表';

CREATE TABLE IF NOT EXISTS `point_records` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '积分流水ID',
  `user_id` BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  `delta` INT NOT NULL COMMENT '积分变化值',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_point_records_user_created_at` (`user_id`, `created_at`),
  KEY `idx_point_records_created_at_user_delta` (`created_at`, `user_id`, `delta`),
  CONSTRAINT `fk_point_records_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='积分流水表';

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '通知ID',
  `user_id` BIGINT UNSIGNED NOT NULL COMMENT '通知接收者ID',
  `actor_id` BIGINT UNSIGNED DEFAULT NULL COMMENT '触发通知的用户ID',
  `type` VARCHAR(50) NOT NULL COMMENT '通知类型',
  `title` VARCHAR(100) NOT NULL COMMENT '通知标题',
  `content` VARCHAR(255) NOT NULL COMMENT '通知内容',
  `related_question_id` BIGINT UNSIGNED DEFAULT NULL COMMENT '关联问题ID',
  `related_answer_id` BIGINT UNSIGNED DEFAULT NULL COMMENT '关联回答ID',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否已读',
  `read_at` DATETIME DEFAULT NULL COMMENT '已读时间',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_notifications_user_created_at` (`user_id`, `created_at`),
  KEY `idx_notifications_user_is_read_created_at` (`user_id`, `is_read`, `created_at`),
  CONSTRAINT `fk_notifications_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_notifications_actor_id` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_notifications_related_question_id` FOREIGN KEY (`related_question_id`) REFERENCES `questions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_notifications_related_answer_id` FOREIGN KEY (`related_answer_id`) REFERENCES `answers` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='通知表';

CREATE TABLE IF NOT EXISTS `votes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '点赞ID',
  `user_id` BIGINT UNSIGNED NOT NULL COMMENT '点赞用户ID',
  `target_type` ENUM('question', 'answer') NOT NULL COMMENT '点赞目标类型',
  `target_id` BIGINT UNSIGNED NOT NULL COMMENT '点赞目标ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_votes_user_target` (`user_id`, `target_type`, `target_id`),
  KEY `idx_votes_target` (`target_type`, `target_id`),
  CONSTRAINT `fk_votes_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='点赞表';
