// 用户类型
export interface User {
  id: number;
  username: string;
  email: string;
  avatar: string | null;
  points: number;
  createdAt: string;
}

// 用户统计信息
export interface UserStats {
  questionCount: number;
  answerCount: number;
  questionLikeCount: number;
  answerLikeCount: number;
  totalLikeCount: number;
  questionViewCount: number;
  acceptedAnswerCount: number;
}

// 问题类型
export interface Question {
  id: number;
  title: string;
  content: string;
  tags: string[];
  cover: string | null;
  authorId: number;
  authorName: string;
  views: number;
  answerCount: number;
  voteCount: number;
  isSolved: boolean;
  isLiked?: boolean; // 当前用户是否已点赞
  createdAt: string;
  updatedAt: string;
}

// 回答类型
export interface Answer {
  id: number;
  questionId: number;
  questionTitle?: string;
  content: string;
  authorId: number;
  authorName: string;
  voteCount: number;
  commentCount: number;
  isAccepted: boolean;
  isLiked?: boolean; // 当前用户是否已点赞
  createdAt: string;
  updatedAt: string;
}

export interface AnswerComment {
  id: number;
  answerId: number;
  authorId: number;
  authorName: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: number;
  userId: number;
  actorId: number | null;
  actorName: string | null;
  type: string;
  title: string;
  content: string;
  relatedQuestionId: number | null;
  relatedAnswerId: number | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface RankingUser {
  rank: number;
  id: number;
  username: string;
  avatar: string | null;
  points: number;
  createdAt: string;
}

export interface PointsRankingResponseData {
  list: RankingUser[];
  myRank: number | null;
  type: 'total' | 'daily';
  pagination: Pagination;
}

// 分页信息
export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
}

export type AnswerSortBy = 'latest' | 'hot' | 'acceptedFirst';
export type SortDirection = 'asc' | 'desc';

// API 响应基础类型
export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  message: string;
}

// 列表响应类型
export interface ListResponse<T> {
  list: T[];
  pagination: Pagination;
}
