import { useState, useEffect, type FormEvent } from 'react'
import './Modal.css'

interface BookFormProps {
  visible: boolean
  onClose: () => void
  onSave: (data: { title: string; author: string; notes: string; borrowDate?: string }) => void
  initialData?: { title: string; author: string; notes: string; borrowDate?: string }
  showDate?: boolean
  title?: string
}

export default function BookFormModal({ visible, onClose, onSave, initialData, showDate = false, title = '新增记录' }: BookFormProps) {
  const [bookTitle, setBookTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [notes, setNotes] = useState('')
  const [borrowDate, setBorrowDate] = useState('')

  useEffect(() => {
    if (initialData) {
      setBookTitle(initialData.title)
      setAuthor(initialData.author)
      setNotes(initialData.notes)
      setBorrowDate(initialData.borrowDate || '')
    } else {
      setBookTitle('')
      setAuthor('')
      setNotes('')
      setBorrowDate(new Date().toISOString().split('T')[0])
    }
  }, [initialData, visible])

  if (!visible) return null

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!bookTitle.trim() || !author.trim()) return
    const data: { title: string; author: string; notes: string; borrowDate?: string } = {
      title: bookTitle.trim(),
      author: author.trim(),
      notes: notes.trim(),
    }
    if (showDate) {
      data.borrowDate = borrowDate
    }
    onSave(data)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>书名 *</label>
              <input
                type="text"
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="请输入书名"
                autoFocus
              />
            </div>
            <div className="form-group">
              <label>作者 *</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="请输入作者"
              />
            </div>
            {showDate && (
              <div className="form-group">
                <label>借阅时间</label>
                <input
                  type="date"
                  value={borrowDate}
                  onChange={(e) => setBorrowDate(e.target.value)}
                />
              </div>
            )}
            <div className="form-group">
              <label>备注</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="请输入备注（可选）"
                rows={3}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>取消</button>
            <button type="submit" className="btn btn-primary">保存</button>
          </div>
        </form>
      </div>
    </div>
  )
}
