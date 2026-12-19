import { useState } from 'react'
import { useStore } from '../store/dataStore'
import ReadHistory from './ReadHistory'
import WishList from './WishList'
import './Home.css'

type Tab = 'read' | 'wish'

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('read')
  const { username, logout } = useStore()

  return (
    <div className="home-page">
      <header className="home-header">
        <div className="header-left">
          <span className="header-logo">📚</span>
          <h1>图书管理系统</h1>
        </div>
        <div className="header-right">
          <span className="user-badge">
            <span className="user-avatar">{username[0]?.toUpperCase()}</span>
            {username}
          </span>
          <button className="logout-btn" onClick={logout}>退出</button>
        </div>
      </header>

      <main className="home-main">
        <div className="tabs-container">
          <button
            className={`tab-btn ${activeTab === 'read' ? 'active' : ''}`}
            onClick={() => setActiveTab('read')}
          >
            <span className="tab-icon">📖</span>
            阅读历史
          </button>
          <button
            className={`tab-btn ${activeTab === 'wish' ? 'active' : ''}`}
            onClick={() => setActiveTab('wish')}
          >
            <span className="tab-icon">⭐</span>
            意愿清单
          </button>
        </div>

        <div className="tab-content">
          {activeTab === 'read' ? <ReadHistory /> : <WishList />}
        </div>
      </main>
    </div>
  )
}
