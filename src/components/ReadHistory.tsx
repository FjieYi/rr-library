import { useEffect, useState } from 'react'
import { useStore } from '../store/dataStore'
import BookFormModal from './BookFormModal'
import ImageImportModal from './ImageImportModal'
import SearchBar from './SearchBar'
import Pagination from './Pagination'
import RecordCards from './RecordCards'
import { usePagedRecords, hasActiveFilters } from '../hooks/usePagedRecords'
import './Table.css'
import type { ReadRecord } from '../types'
import type { RecordInput } from '../api/readHistory'

const formatDateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('zh-CN', { hour12: false }) : '-'

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('zh-CN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        }).replace(/\//g, '-') : '-'

export default function ReadHistory() {
  const {
    readHistories,
    loading,
    error,
    clearError,
    fetchReadHistories,
    addReadHistory,
    updateReadHistory,
    removeReadHistory,
  } = useStore()
  const [showForm, setShowForm] = useState(false)
  const [showImageImport, setShowImageImport] = useState(false)
  const [editingRecord, setEditingRecord] = useState<ReadRecord | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)

  // 检索（书名/作者/借阅时间，日级别）+ 分页
  const {
    filters,
    setFilters,
    page,
    totalPages,
    pageSize,
    setPageSize,
    setPage,
    paged,
    total,
  } = usePagedRecords(readHistories, 'borrowTime')

  useEffect(() => {
    void fetchReadHistories()
  }, [fetchReadHistories])

  const handleAdd = () => {
    setEditingRecord(null)
    setShowForm(true)
  }

  const handleEdit = (record: ReadRecord) => {
    setEditingRecord(record)
    setShowForm(true)
  }

  const handleSave = async (data: RecordInput) => {
    if (editingRecord) {
      await updateReadHistory(editingRecord.id, data)
    } else {
      await addReadHistory(data)
    }
    setEditingRecord(null)
    setShowForm(false)
  }

  const handleDelete = async (id: number) => {
    if (deleteConfirm === id) {
      setDeleteConfirm(null)
      try {
        await removeReadHistory(id)
      } catch {
        // 错误已写入 store，由错误横幅展示
      }
    } else {
      setDeleteConfirm(id)
      setTimeout(() => setDeleteConfirm(null), 3000)
    }
  }

  // 手机窄屏上的卡片字段（与表格列一致）
  const cardFields = (r: ReadRecord) => [
    { label: '作者', value: r.author || '-' },
    { label: '借阅时间', value: formatDate(r.borrowTime) },
    { label: '创建时间', value: formatDateTime(r.createTime) },
    { label: '书评', value: r.bookComment || '-' },
    { label: '备注', value: r.note || '-' },
  ]

  const emptyInfo =
    loading && readHistories.length === 0
      ? { icon: '⏳', text: '加载中...' }
      : readHistories.length === 0
        ? { icon: '📭', text: '暂无阅读记录' }
        : { icon: '🔍', text: '没有匹配的记录' }

  const handleImport = async (books: { title: string; author?: string }[]) => {
    for (const book of books) {
      try {
        await addReadHistory({
          bookName: book.title,
          author: book.author,
          borrowTime: new Date().toISOString(),
          note: '识图导入',
        })
      } catch {
        // 书名重复等失败时跳过，错误已写入 store
      }
    }
  }

  return (
    <div className="table-section">
      <div className="table-toolbar">
        <div className="toolbar-left">
          <h2>阅读历史</h2>
          <span className="record-count">
            {hasActiveFilters(filters)
              ? `检索到 ${total} 条（共 ${readHistories.length} 条）`
              : `${readHistories.length} 条记录`}
          </span>
        </div>
        <div className="toolbar-middle">
          <SearchBar filters={filters} onChange={setFilters} timeLabel="借阅时间" />
        </div>
        <div className="toolbar-right">
          <button className="btn btn-accent" onClick={() => setShowImageImport(true)}>
            📷 识图导入
          </button>
          <button className="btn btn-primary" onClick={handleAdd}>
            + 新增
          </button>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button className="error-close" onClick={clearError}>×</button>
        </div>
      )}

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th className="col-id">序号</th>
              <th className="col-title">书名</th>
              <th className="col-author">作者</th>
              <th className="col-comment">书评</th>
              <th className="col-notes">备注</th>
              <th className="col-datetime">借阅时间</th>
              <th className="col-datetime">创建时间</th>
              <th className="col-actions">操作</th>
            </tr>
          </thead>
          <tbody>
            {loading && readHistories.length === 0 ? (
              <tr>
                <td colSpan={8} className="empty-row">
                  <div className="empty-state">
                    <span className="empty-icon">⏳</span>
                    <span>加载中...</span>
                  </div>
                </td>
              </tr>
            ) : readHistories.length === 0 ? (
              <tr>
                <td colSpan={8} className="empty-row">
                  <div className="empty-state">
                    <span className="empty-icon">📭</span>
                    <span>暂无阅读记录</span>
                  </div>
                </td>
              </tr>
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={8} className="empty-row">
                  <div className="empty-state">
                    <span className="empty-icon">🔍</span>
                    <span>没有匹配的记录</span>
                  </div>
                </td>
              </tr>
            ) : (
              paged.map((record, index) => (
                <tr key={record.id}>
                  <td className="col-id">{(page - 1) * pageSize + index + 1}</td>
                  <td className="col-title"><span className="title-text">{record.bookName}</span></td>
                  <td className="col-author">{record.author || '-'}</td>
                  <td className="col-comment">
                    <span className="comment-text" title={record.bookComment || ''}>
                      {record.bookComment || '-'}
                    </span>
                  </td>
                  <td className="col-notes"><span className="notes-text">{record.note || '-'}</span></td>
                  <td className="col-datetime">{formatDate(record.borrowTime)}</td>
                  <td className="col-datetime">{formatDateTime(record.createTime)}</td>
                  <td className="col-actions">
                    <div className="action-btns">
                      <button className="btn-sm btn-edit" onClick={() => handleEdit(record)}>编辑</button>
                      <button
                        className={`btn-sm ${deleteConfirm === record.id ? 'btn-confirm-delete' : 'btn-delete'}`}
                        onClick={() => handleDelete(record.id)}
                      >
                        {deleteConfirm === record.id ? '确认删除' : '删除'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* 手机等窄屏（≤640px）显示卡片列表，宽屏由 CSS 隐藏 */}
        <RecordCards
          records={paged}
          startIndex={(page - 1) * pageSize}
          fields={cardFields}
          onEdit={handleEdit}
          onDelete={handleDelete}
          deleteConfirm={deleteConfirm}
          emptyIcon={emptyInfo.icon}
          emptyText={emptyInfo.text}
        />
      </div>

      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />

      <BookFormModal
        visible={showForm}
        onClose={() => setShowForm(false)}
        onSave={handleSave}
        showBorrowTime
        title={editingRecord ? '编辑阅读记录' : '新增阅读记录'}
        initialData={editingRecord ?? undefined}
      />

      <ImageImportModal
        visible={showImageImport}
        onClose={() => setShowImageImport(false)}
        onImported={handleImport}
      />
    </div>
  )
}
