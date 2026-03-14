import http from '../lib/http';

// 认证相关接口
export const authApi = {
  // 注册
  register: (data: { username: string; email: string; password: string }) => {
    return http.post('/auth/register', data);
  },

  // 登录
  login: (data: { username: string; password: string }) => {
    return http.post('/auth/login', data);
  },
};

// 问题相关接口
export const questionApi = {
  // 获取问题列表
  getQuestions: (params?: {
    page?: number;
    pageSize?: number;
    keyword?: string;
    tag?: string;
    status?: 'all' | 'solved' | 'unsolved';
    sortBy?: 'latest' | 'hot' | 'unanswered';
  }) => {
    return http.get('/questions', { params });
  },

  // 获取问题详情
  getQuestionById: (id: number) => {
    return http.get(`/questions/${id}`);
  },

  // 创建问题
  createQuestion: (data: {
    title: string;
    content: string;
    tags?: string[];
    cover?: string | null;
  }) => {
    return http.post('/questions', data);
  },

  // 更新问题
  updateQuestion: (
    id: number,
    data: {
      title?: string;
      content?: string;
      tags?: string[];
      cover?: string | null;
    }
  ) => {
    return http.put(`/questions/${id}`, data);
  },

  // 删除问题
  deleteQuestion: (id: number) => {
    return http.delete(`/questions/${id}`);
  },

  // 点赞问题
  likeQuestion: (id: number) => {
    return http.post(`/questions/${id}/like`);
  },

  // 取消点赞问题
  unlikeQuestion: (id: number) => {
    return http.delete(`/questions/${id}/like`);
  },
};

// 回答相关接口
export const answerApi = {
  // 获取问题的回答列表
  getAnswers: (
    questionId: number,
    params?: {
      page?: number;
      pageSize?: number;
      sortBy?: 'latest' | 'hot' | 'acceptedFirst';
      sortDirection?: 'asc' | 'desc';
    }
  ) => {
    return http.get(`/questions/${questionId}/answers`, { params });
  },

  // 获取回答详情
  getAnswerById: (id: number) => {
    return http.get(`/answers/${id}`);
  },

  // 创建回答
  createAnswer: (questionId: number, data: { content: string }) => {
    return http.post(`/questions/${questionId}/answers`, data);
  },

  // 删除回答
  deleteAnswer: (id: number) => {
    return http.delete(`/answers/${id}`);
  },

  // 采纳回答
  acceptAnswer: (id: number) => {
    return http.post(`/answers/${id}/accept`);
  },

  // 取消采纳回答
  unacceptAnswer: (id: number) => {
    return http.delete(`/answers/${id}/accept`);
  },

  // 点赞回答
  likeAnswer: (id: number) => {
    return http.post(`/answers/${id}/like`);
  },

  // 取消点赞回答
  unlikeAnswer: (id: number) => {
    return http.delete(`/answers/${id}/like`);
  },
};

// 评论相关接口
export const commentApi = {
  // 获取回答评论列表
  getComments: (
    answerId: number,
    params?: {
      page?: number;
      pageSize?: number;
    }
  ) => {
    return http.get(`/answers/${answerId}/comments`, { params });
  },

  // 创建评论
  createComment: (answerId: number, data: { content: string }) => {
    return http.post(`/answers/${answerId}/comments`, data);
  },

  // 删除评论
  deleteComment: (commentId: number) => {
    return http.delete(`/comments/${commentId}`);
  },
};

// 个人中心相关接口
export const userApi = {
  // 获取个人中心信息
  getProfile: () => {
    return http.get('/me/profile');
  },

  // 获取个人问题列表
  getMyQuestions: (params?: {
    page?: number;
    pageSize?: number;
    status?: 'all' | 'solved' | 'unsolved';
    sortBy?: 'latest' | 'hot' | 'unanswered';
  }) => {
    return http.get('/me/questions', { params });
  },

  // 获取个人回答列表
  getMyAnswers: (params?: {
    page?: number;
    pageSize?: number;
    sortBy?: 'latest' | 'hot' | 'acceptedFirst';
  }) => {
    return http.get('/me/answers', { params });
  },
};

export const notificationApi = {
  getNotifications: (params?: { page?: number; pageSize?: number }) => {
    return http.get('/me/notifications', { params });
  },

  getUnreadCount: () => {
    return http.get('/me/notifications/unread-count');
  },

  markAsRead: (id: number) => {
    return http.post(`/notifications/${id}/read`);
  },

  markAllAsRead: () => {
    return http.post('/me/notifications/read-all');
  },
};

export const rankingApi = {
  getPointsRanking: (params?: { page?: number; pageSize?: number; type?: 'total' | 'daily' }) => {
    return http.get('/rankings/points', { params });
  },
};
