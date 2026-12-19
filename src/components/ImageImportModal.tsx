import { useState, useRef, type DragEvent, type ChangeEvent } from 'react'
import './ImageImport.css'

interface ImageImportProps {
  visible: boolean
  onClose: () => void
  onImported: (books: { title: string; author?: string }[]) => void
}

export default function ImageImportModal({ visible, onClose, onImported }: ImageImportProps) {
  const [preview, setPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [recognized, setRecognized] = useState<{ title: string; author?: string }[]>([])
  const [step, setStep] = useState<'upload' | 'result'>('upload')
  const inputRef = useRef<HTMLInputElement>(null)

  if (!visible) return null

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (e) => {
      setPreview(e.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault()
  }

  const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  const simulateRecognize = () => {
    setLoading(true)
    // Simulate OCR/book recognition delay
    setTimeout(() => {
      const mockBooks = [
        { title: '活着', author: '余华' },
        { title: '百年孤独', author: '加西亚·马尔克斯' },
        { title: '三体', author: '刘慈欣' },
      ]
      setRecognized(mockBooks)
      setStep('result')
      setLoading(false)
    }, 1500)
  }

  const handleConfirm = () => {
    onImported(recognized)
    handleClose()
  }

  const handleClose = () => {
    setPreview(null)
    setRecognized([])
    setStep('upload')
    setLoading(false)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-card image-import-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>📖 识图导入</h3>
          <button className="modal-close" onClick={handleClose}>×</button>
        </div>
        <div className="modal-body">
          {step === 'upload' ? (
            <>
              <div
                className={`upload-zone ${preview ? 'has-preview' : ''}`}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => inputRef.current?.click()}
              >
                {preview ? (
                  <img src={preview} alt="预览" className="upload-preview" />
                ) : (
                  <div className="upload-placeholder">
                    <div className="upload-icon">📷</div>
                    <p>点击或拖拽图片到此处</p>
                    <span>支持 JPG、PNG 格式</span>
                  </div>
                )}
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUpload}
                  style={{ display: 'none' }}
                />
              </div>
              {preview && (
                <button
                  className="btn btn-primary recognize-btn"
                  onClick={simulateRecognize}
                  disabled={loading}
                >
                  {loading ? (
                    <><span className="spinner" /> 识别中...</>
                  ) : (
                    '开始识别'
                  )}
                </button>
              )}
            </>
          ) : (
            <>
              <div className="recognize-result">
                <div className="result-header">
                  <span className="result-icon">✅</span>
                  <span>识别到 {recognized.length} 本书籍</span>
                </div>
                <div className="result-list">
                  {recognized.map((book, i) => (
                    <div key={i} className="result-item">
                      <span className="item-num">{i + 1}</span>
                      <div className="item-info">
                        <span className="item-title">{book.title}</span>
                        <span className="item-author">{book.author || '-'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
        <div className="modal-footer">
          {step === 'result' && (
            <>
              <button className="btn btn-ghost" onClick={handleClose}>取消</button>
              <button className="btn btn-primary" onClick={handleConfirm}>确认导入</button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
