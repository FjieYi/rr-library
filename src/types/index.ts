// 对应 READ_HISTORY 表：
// isBorrow=true 为阅读历史，isBorrow=false 为意愿清单
export interface ReadRecord {
  id: number
  bookName: string
  author: string | null
  borrowTime: string | null
  createTime: string
  bookComment: string | null
  note: string | null
  isBorrow: boolean
}
