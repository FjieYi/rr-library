import type { ReadRecord } from '../types'

// 手机等窄屏上替代表格的记录卡片列表（宽屏下由 CSS 隐藏，仅 ≤640px 显示）
export interface CardField {
  label: string
  value: string
}

export default function RecordCards({
  records,
  startIndex,
  fields,
  onEdit,
  onDelete,
  deleteConfirm,
  emptyIcon,
  emptyText,
}: {
  records: ReadRecord[]
  /** 本页第一条记录在全部记录中的序号（0 起） */
  startIndex: number
  fields: (record: ReadRecord) => CardField[]
  onEdit: (record: ReadRecord) => void
  onDelete: (id: number) => void
  deleteConfirm: number | null
  emptyIcon: string
  emptyText: string
}) {
  if (records.length === 0) {
    return (
      <div className="record-cards-empty">
        <span className="empty-icon">{emptyIcon}</span>
        <span>{emptyText}</span>
      </div>
    )
  }

  return (
    <div className="record-cards">
      {records.map((record, index) => (
        <div key={record.id} className="record-card">
          <div className="record-card-header">
            <span className="record-card-index">{startIndex + index + 1}</span>
            <span className="record-card-title">{record.bookName}</span>
          </div>
          <div className="record-card-meta">
            {fields(record).map((field) => (
              <div key={field.label} className="record-card-field">
                <span className="field-label">{field.label}</span>
                <span className="field-value" title={field.value}>
                  {field.value}
                </span>
              </div>
            ))}
          </div>
          <div className="record-card-actions">
            <button type="button" className="btn-sm btn-edit" onClick={() => onEdit(record)}>
              编辑
            </button>
            <button
              type="button"
              className={`btn-sm ${deleteConfirm === record.id ? 'btn-confirm-delete' : 'btn-delete'}`}
              onClick={() => onDelete(record.id)}
            >
              {deleteConfirm === record.id ? '确认删除' : '删除'}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
