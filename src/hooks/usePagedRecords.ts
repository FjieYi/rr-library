import { useMemo, useState } from 'react'
import type { ReadRecord } from '../types'

// 检索条件：书名/作者为大小写不敏感的模糊包含匹配；时间为日级别（YYYY-MM-DD）模糊匹配，
// 例如 "2026-12" 可匹配 2026 年 12 月的所有记录，三者可单独或联合使用
export interface SearchFilters {
  bookName: string
  author: string
  time: string
}

export const EMPTY_FILTERS: SearchFilters = { bookName: '', author: '', time: '' }

export const PAGE_SIZES = [10, 20, 30, 50, 100]
export const DEFAULT_PAGE_SIZE = 10

// 把 ISO 时间转成本地时区的 YYYY-MM-DD（检索只精确到日）
const toDateString = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function hasActiveFilters(filters: SearchFilters) {
  return Boolean(filters.bookName.trim() || filters.author.trim() || filters.time.trim())
}

export function usePagedRecords(
  records: ReadRecord[],
  timeField: 'borrowTime' | 'createTime',
) {
  const [filters, setFiltersState] = useState<SearchFilters>(EMPTY_FILTERS)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)

  const filtered = useMemo(() => {
    const bookName = filters.bookName.trim().toLowerCase()
    const author = filters.author.trim().toLowerCase()
    const time = filters.time.trim()
    if (!bookName && !author && !time) return records
    return records.filter((r) => {
      if (bookName && !r.bookName.toLowerCase().includes(bookName)) return false
      if (author && !(r.author ?? '').toLowerCase().includes(author)) return false
      if (time && !toDateString(r[timeField]).includes(time)) return false
      return true
    })
  }, [records, filters, timeField])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  // 删除等操作导致当前页超出范围时自动回退到最后一页
  const safePage = Math.min(page, totalPages)
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize],
  )

  const setFilters = (next: SearchFilters) => {
    setFiltersState(next)
    setPage(1) // 检索条件变化后回到第一页
  }

  const updatePageSize = (size: number) => {
    setPageSize(size)
    setPage(1)
  }

  return {
    filters,
    setFilters,
    page: safePage,
    totalPages,
    pageSize,
    setPageSize: updatePageSize,
    setPage,
    paged,
    total: filtered.length,
  }
}
