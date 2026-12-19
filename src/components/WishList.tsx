import { useState } from 'react'
import { useStore } from '../store/dataStore'
import BookFormModal from './BookFormModal'
import './Table.css'

export default function WishList() {
  const { wishList, addWish, updateWish, deleteWish } = useStore()
  const [showForm, setShowForm] = useState(false)
  const [editingItem, setEditingItem] = useState<{ id: number; title: string; author: string; notes: string } | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)

  const handleAdd = () => {
    setEditingItem(null)
    setShowForm(true)
  }

  const handleEdit = (item: typeof wishList[0]) => {
    setEditingItem(item)
    setShowForm(true)
  }

  const handleSave = (data: { title: string; author: string; notes: string }) => {
    if (editingItem) {
      updateWish(editingItem.id, data)
    } else {
      addWish(data)
    }
  }

  const handleDelete = (id: number) => {
    if (deleteConfirm === id) {
      deleteWish(id)
      setDeleteConfirm(null)
    } else {
      setDeleteConfirm(id)
      setTimeout(() => setDeleteConfirm(null), 3000)
    }
  }

  return (
    <div className="table-section">
      <div className="table-toolbar">
        <div className="toolbar-left">
          <h2>意愿清单</h2>
          <span className="record-count">{wishList.length} 本想读</span>
        </div>
        <div className="toolbar-right">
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
              <th className="col-notes">备注</th>
              <th className="col-actions">操作</th>
            </tr>
          </thead>
          <tbody>
            {wishList.length === 0 ? (
              <tr>
                <td colSpan={5} className="empty-row">
                  <div className="empty-state">
                    <span className="empty-icon">📝</span>
                    <span>意愿清单为空</span>
                  </div>
                </td>
              </tr>
            ) : (
              wishList.map((item, index) => (
                <tr key={item.id}>
                  <td className="col-id">{index + 1}</td>
                  <td className="col-title"><span className="title-text">{item.title}</span></td>
                  <td className="col-author">{item.author}</td>
                  <td className="col-notes"><span className="notes-text">{item.notes || '-'}</span></td>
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
      </div>

      <BookFormModal
        visible={showForm}
        onClose={() => setShowForm(false)}
        onSave={handleSave}
        showDate={false}
        title={editingItem ? '编辑意愿' : '新增意愿'}
        initialData={editingItem ? {
          title: editingItem.title,
          author: editingItem.author,
          notes: editingItem.notes,
        } : undefined}
      />
    </div>
  )
}
