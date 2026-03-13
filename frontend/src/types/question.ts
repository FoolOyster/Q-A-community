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

export interface PaginationData {
  page: number
  pageSize: number
  total: number
}

export interface QuestionListData {
  list: QuestionItem[]
  pagination: PaginationData
}
