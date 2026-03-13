export interface UserStats {
  questionCount: number
  answerCount: number
  questionLikeCount: number
  answerLikeCount: number
  totalLikeCount: number
  questionViewCount: number
  acceptedAnswerCount: number
}

export interface AuthUser {
  id: number
  username: string
  email: string
  avatar: string | null
  points: number
  createdAt: string
  stats?: UserStats
}

export interface AuthResponse<T> {
  success: boolean
  data: T
  message: string
}
