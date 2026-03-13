export interface QuestionItem {
  id: number
  title: string
  content: string
  tags: string[]
  cover: string | null
  authorId: number
  authorName: string
  views: number
  answerCount: number
  voteCount: number
  isSolved: boolean
  createdAt: string
  updatedAt: string
}

export interface AnswerItem {
  id: number
  questionId: number
  questionTitle?: string
  content: string
  authorId: number
  authorName: string
  voteCount: number
  isAccepted: boolean
  createdAt: string
  updatedAt: string
}

export interface PaginationData {
  page: number
  pageSize: number
  total: number
}

export interface QuestionListData {
  list: QuestionItem[]
  pagination: PaginationData
}

export interface AnswerListData {
  list: AnswerItem[]
  pagination: PaginationData
}
