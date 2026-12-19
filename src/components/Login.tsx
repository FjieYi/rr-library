import { useState, type FormEvent } from 'react'
import { useStore } from '../store/dataStore'
import './Login.css'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const login = useStore((s) => s.login)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!username.trim()) {
      setError('请输入用户名')
      return
    }
    if (!password.trim()) {
      setError('请输入密码')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      // 服务端校验账号/密码（来自服务器上 pwds.properties 的 loginname/loginpw）
      await login(username.trim(), password)
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败，请稍后重试')
      setSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-bg-shapes">
        <div className="shape shape-1" />
        <div className="shape shape-2" />
        <div className="shape shape-3" />
      </div>
      <div className="login-card">
        <div className="login-header">
          <div className="login-icon">📚</div>
          <h1>图书管理系统</h1>
          <p>Book Management System</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">用户名</label>
            <input
              id="username"
              type="text"
              placeholder="请输入用户名"
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError('') }}
              autoComplete="username"
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">密码</label>
            <input
              id="password"
              type="password"
              placeholder="请输入密码"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError('') }}
              autoComplete="current-password"
            />
          </div>
          {error && <div className="form-error">{error}</div>}
          <button type="submit" className="login-btn" disabled={submitting}>
            {submitting ? '登录中…' : '登 录'}
          </button>
        </form>
      </div>
    </div>
  )
}
