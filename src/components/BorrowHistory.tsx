import { useState } from 'react'
import { useStore } from '../store/dataStore'
import BookFormModal from './BookFormModal'
import ImageImportModal from './ImageImportModal'
import './Table.css'

export default function BorrowHistory() {
  const { borrowRecords, addBorrow, updateBorrow, deleteBorrow } = useStore()
  const [showForm, setShowForm] = useState(false)
  const [showImageImport, setShowImageImport] = useState(false)
  const [editingRecord, setEditingRecord] = useState<{ id: number; title: string; author: string; notes: string; borrowDate: string } | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)

  const handleAdd = () => {
    setEditingRecord(null)
    setShowForm(true)
  }

  const handleEdit = (record: typeof borrowRecords[0]) => {
    setEditingRecord(record)
    setShowForm(true)
  }

  const handleSave = (data: { title: string; author: string; notes: string; borrowDate?: string }) => {
    if (editingRecord) {
      updateBorrow(editingRecord.id, {
        title: data.title,
        author: data.author,
        notes: data.notes,
        borrowDate: data.borrowDate || editingRecord.borrowDate,
      })
    } else {
      addBorrow({
        title: data.title,
        author: data.author,
        notes: data.notes,
        borrowDate: data.borrowDate || new Date().toISOString().split('T')[0],
      })
    }
  }

  const handleDelete = (id: number) => {
    if (deleteConfirm === id) {
      deleteBorrow(id)
      setDeleteConfirm(null)
    } else {
      setDeleteConfirm(id)
      setTimeout(() => setDeleteConfirm(null), 3000)
    }
  }

  const handleImport = (books: { title: string; author: string }[]) => {
    const today = new Date().toISOString().split('T')[0]
    books.forEach((book) => {
      addBorrow({ title: book.title, author: book.author, borrowDate: today, notes: '识图导入' })
    })
  }

  return (
    <div className="table-section">
      <div className="table-toolbar">
        <div className="toolbar-left">
          <h2>借阅历史</h2>
          <span className="record-count">{borrowRecords.length} 条记录</span>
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

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th className="col-id">序号</th>
              <th className="col-title">书名</th>
              <th className="col-author">作者</th>
              <th className="col-date">借阅时间</th>
              <th className="col-notes">备注</th>
              <th className="col-actions">操作</th>
            </tr>
          </thead>
          <tbody>
            {borrowRecords.length === 0 ? (
              <tr>
                <td colSpan={6} className="empty-row">
                  <div className="empty-state">
                    <span className="empty-icon">📭</span>
                    <span>暂无借阅记录</span>
                  </div>
                </td>
              </tr>
            ) : (
              borrowRecords.map((record, index) => (
                <tr key={record.id}>
                  <td className="col-id">{index + 1}</td>
                  <td className="col-title"><span className="title-text">{record.title}</span></td>
                  <td className="col-author">{record.author}</td>
                  <td className="col-date">{record.borrowDate}</td>
                  <td className="col-notes"><span className="notes-text">{record.notes || '-'}</span></td>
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
      </div>

      <BookFormModal
        visible={showForm}
        onClose={() => setShowForm(false)}
        onSave={handleSave}
        showDate
        title={editingRecord ? '编辑记录' : '新增借阅'}
        initialData={editingRecord ? {
          title: editingRecord.title,
          author: editingRecord.author,
          notes: editingRecord.notes,
          borrowDate: editingRecord.borrowDate,
        } : undefined}
      />

      <ImageImportModal
        visible={showImageImport}
        onClose={() => setShowImageImport(false)}
        onImported={handleImport}
      />
    </div>
  )
}
