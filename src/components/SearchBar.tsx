import { EMPTY_FILTERS, hasActiveFilters, type SearchFilters } from '../hooks/usePagedRecords'

// 书名/作者/时间三字段的模糊检索栏，放在“新增”按钮左侧的空白区域
export default function SearchBar({
  filters,
  onChange,
  timeLabel,
}: {
  filters: SearchFilters
  onChange: (filters: SearchFilters) => void
  timeLabel: string
}) {
  const set = (key: keyof SearchFilters, value: string) =>
    onChange({ ...filters, [key]: value })

  return (
    <div className="search-bar">
      <span className="search-icon">🔍</span>
      <input
        className="search-input"
        placeholder="书名（模糊）"
        value={filters.bookName}
        onChange={(e) => set('bookName', e.target.value)}
      />
      <input
        className="search-input"
        placeholder="作者（模糊）"
        value={filters.author}
        onChange={(e) => set('author', e.target.value)}
      />
      <input
        className="search-input"
        placeholder={`${timeLabel}（如 2026-12）`}
        value={filters.time}
        onChange={(e) => set('time', e.target.value)}
        title={`按${timeLabel}检索，精确到日，可输入部分日期如 2026-12 或 2026-12-01`}
      />
      {hasActiveFilters(filters) && (
        <button type="button" className="btn-sm search-clear-btn" onClick={() => onChange(EMPTY_FILTERS)}>
          清除
        </button>
      )}
    </div>
  )
}
