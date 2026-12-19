import { useState, useEffect, type FormEvent } from 'react'
import './Modal.css'
import type { ReadRecord } from '../types'
import type { RecordInput } from '../api/readHistory'

interface BookFormProps {
  visible: boolean
  onClose: () => void
  onSave: (data: RecordInput) => Promise<void>
  initialData?: ReadRecord
  showBorrowTime?: boolean
  title?: string
}

const pad = (n: number) => String(n).padStart(2, '0')

// timestamptz → datetime-local 输入框需要的本地时间格式
const toLocalInputValue = (iso: string) => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function BookFormModal({
  visible,
  onClose,
  onSave,
  initialData,
  showBorrowTime = false,
  title = '新增记录',
}: BookFormProps) {
  const [bookName, setBookName] = useState('')
  const [author, setAuthor] = useState('')
  const [borrowTime, setBorrowTime] = useState('')
  const [bookComment, setBookComment] = useState('')
  const [note, setNote] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (initialData) {
      setBookName(initialData.bookName)
      setAuthor(initialData.author || '')
      setBorrowTime(initialData.borrowTime ? toLocalInputValue(initialData.borrowTime) : '')
      setBookComment(initialData.bookComment || '')
      setNote(initialData.note || '')
    } else {
      setBookName('')
      setAuthor('')
      setBorrowTime(toLocalInputValue(new Date().toISOString()))
      setBookComment('')
      setNote('')
    }
    setSaveError('')
    setSaving(false)
  }, [initialData, visible])

  if (!visible) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!bookName.trim()) {
      setSaveError('请输入书名')
      return
    }
    if (!author.trim()) {
      setSaveError('请输入作者')
      return
    }
    if (showBorrowTime && !borrowTime) {
      setSaveError('请选择借阅时间')
      return
    }
    setSaving(true)
    setSaveError('')
    try {
      await onSave({
        bookName: bookName.trim(),
        author: author.trim(),
        borrowTime: showBorrowTime ? borrowTime : undefined,
        bookComment: bookComment.trim() || undefined,
        note: note.trim() || undefined,
      })
      onClose()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : '保存失败，请重试')
    } finally {
      setSaving(false)
    }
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
                maxLength={50}
                value={bookName}
                onChange={(e) => setBookName(e.target.value)}
                placeholder="请输入书名"
                autoFocus
              />
            </div>
            <div className="form-group">
              <label>作者 *</label>
              <input
                type="text"
                maxLength={100}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="请输入作者"
              />
            </div>
            {showBorrowTime && (
              <div className="form-group">
                <label>借阅时间 *</label>
                <input
                  type="datetime-local"
                  value={borrowTime}
                  onChange={(e) => setBorrowTime(e.target.value)}
                />
              </div>
            )}
            <div className="form-group">
              <label>书评</label>
              <textarea
                maxLength={1000}
                value={bookComment}
                onChange={(e) => setBookComment(e.target.value)}
                placeholder="请输入书评（可选）"
                rows={3}
              />
            </div>
            <div className="form-group">
              <label>备注</label>
              <textarea
                maxLength={200}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="请输入备注（可选）"
                rows={2}
              />
            </div>
            {saveError && <div className="form-error">{saveError}</div>}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>取消</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? '保存中...' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
