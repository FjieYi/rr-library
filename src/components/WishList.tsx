import { useEffect, useState } from 'react'
import { useStore } from '../store/dataStore'
import BookFormModal from './BookFormModal'
import SearchBar from './SearchBar'
import Pagination from './Pagination'
import RecordCards from './RecordCards'
import { usePagedRecords, hasActiveFilters } from '../hooks/usePagedRecords'
import './Table.css'
import type { ReadRecord } from '../types'
import type { RecordInput } from '../api/readHistory'

const formatDateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('zh-CN', { hour12: false }) : '-'

export default function WishList() {
  const {
    wishList,
    loading,
    error,
    clearError,
    fetchWishList,
    addWish,
    updateWish,
    removeWish,
  } = useStore()
  const [showForm, setShowForm] = useState(false)
  const [editingItem, setEditingItem] = useState<ReadRecord | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)

  // 检索（书名/作者/创建时间，日级别）+ 分页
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
  } = usePagedRecords(wishList, 'createTime')

  useEffect(() => {
    void fetchWishList()
  }, [fetchWishList])

  const handleAdd = () => {
    setEditingItem(null)
    setShowForm(true)
  }

  const handleEdit = (item: ReadRecord) => {
    setEditingItem(item)
    setShowForm(true)
  }

  const handleSave = async (data: RecordInput) => {
    if (editingItem) {
      await updateWish(editingItem.id, data)
    } else {
      await addWish(data)
    }
    setEditingItem(null)
    setShowForm(false)
  }

  const handleDelete = async (id: number) => {
    if (deleteConfirm === id) {
      setDeleteConfirm(null)
      try {
        await removeWish(id)
      } catch {
        // 错误已写入 store，由错误横幅展示
      }
    } else {
      setDeleteConfirm(id)
      setTimeout(() => setDeleteConfirm(null), 3000)
    }
  }

  // 手机窄屏上的卡片字段（与表格列一致）
  const cardFields = (item: ReadRecord) => [
    { label: '作者', value: item.author || '-' },
    { label: '创建时间', value: formatDateTime(item.createTime) },
    { label: '书评', value: item.bookComment || '-' },
    { label: '备注', value: item.note || '-' },
  ]

  const emptyInfo =
    loading && wishList.length === 0
      ? { icon: '⏳', text: '加载中...' }
      : wishList.length === 0
        ? { icon: '📝', text: '意愿清单为空' }
        : { icon: '🔍', text: '没有匹配的记录' }

  return (
    <div className="table-section">
      <div className="table-toolbar">
        <div className="toolbar-left">
          <h2>意愿清单</h2>
          <span className="record-count">
            {hasActiveFilters(filters)
              ? `检索到 ${total} 本（共 ${wishList.length} 本）`
              : `${wishList.length} 本想读`}
          </span>
        </div>
        <div className="toolbar-middle">
          <SearchBar filters={filters} onChange={setFilters} timeLabel="创建时间" />
        </div>
        <div className="toolbar-right">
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
              <th className="col-datetime">创建时间</th>
              <th className="col-actions">操作</th>
            </tr>
          </thead>
          <tbody>
            {loading && wishList.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-row">
                  <div className="empty-state">
                    <span className="empty-icon">⏳</span>
                    <span>加载中...</span>
                  </div>
                </td>
              </tr>
            ) : wishList.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-row">
                  <div className="empty-state">
                    <span className="empty-icon">📝</span>
                    <span>意愿清单为空</span>
                  </div>
                </td>
              </tr>
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-row">
                  <div className="empty-state">
                    <span className="empty-icon">🔍</span>
                    <span>没有匹配的记录</span>
                  </div>
                </td>
              </tr>
            ) : (
              paged.map((item, index) => (
                <tr key={item.id}>
                  <td className="col-id">{(page - 1) * pageSize + index + 1}</td>
                  <td className="col-title"><span className="title-text">{item.bookName}</span></td>
                  <td className="col-author">{item.author || '-'}</td>
                  <td className="col-comment">
                    <span className="comment-text" title={item.bookComment || ''}>
                      {item.bookComment || '-'}
                    </span>
                  </td>
                  <td className="col-notes"><span className="notes-text">{item.note || '-'}</span></td>
                  <td className="col-datetime">{formatDateTime(item.createTime)}</td>
                  <td className="col-actions">
                    <div className="action-btns">
                      <button className="btn-sm btn-edit" onClick={() => handleEdit(item)}>编辑</button>
                      <button
                        className={`btn-sm ${deleteConfirm === item.id ? 'btn-confirm-delete' : 'btn-delete'}`}
                        onClick={() => handleDelete(item.id)}
                      >
                        {deleteConfirm === item.id ? '确认删除' : '删除'}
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
        showBorrowTime={false}
        title={editingItem ? '编辑意愿' : '新增意愿'}
        initialData={editingItem ?? undefined}
      />
    </div>
  )
}
