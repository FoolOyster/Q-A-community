USE `qa_community`;

CREATE INDEX `idx_questions_author_created_at`
ON `questions` (`author_id`, `created_at`);

CREATE INDEX `idx_questions_author_solved_created_at`
ON `questions` (`author_id`, `is_solved`, `created_at`);

CREATE INDEX `idx_answers_question_created_at`
ON `answers` (`question_id`, `created_at`);

CREATE INDEX `idx_answers_question_accepted_created_at`
ON `answers` (`question_id`, `is_accepted`, `created_at`);

CREATE INDEX `idx_answers_question_votes_created_at`
ON `answers` (`question_id`, `votes`, `created_at`);

CREATE INDEX `idx_answers_question_accepted_votes_created_at`
ON `answers` (`question_id`, `is_accepted`, `votes`, `created_at`);

CREATE INDEX `idx_answers_author_created_at`
ON `answers` (`author_id`, `created_at`);

CREATE INDEX `idx_votes_user_created_at`
ON `votes` (`user_id`, `created_at`);

CREATE INDEX `idx_comments_answer_created_at`
ON `comments` (`answer_id`, `created_at`);

CREATE INDEX `idx_comments_author_created_at`
ON `comments` (`author_id`, `created_at`);

CREATE INDEX `idx_notifications_user_created_at`
ON `notifications` (`user_id`, `created_at`);

CREATE INDEX `idx_notifications_user_is_read_created_at`
ON `notifications` (`user_id`, `is_read`, `created_at`);

CREATE INDEX `idx_users_points_created_at_id`
ON `users` (`points`, `created_at`, `id`);

CREATE INDEX `idx_point_records_user_created_at`
ON `point_records` (`user_id`, `created_at`);

CREATE INDEX `idx_point_records_created_at_user_delta`
ON `point_records` (`created_at`, `user_id`, `delta`);
