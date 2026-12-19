import { useState } from 'react'
import { useStore } from '../store/dataStore'
import BorrowHistory from './BorrowHistory'
import WishList from './WishList'
import './Home.css'

type Tab = 'borrow' | 'wish'

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('borrow')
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
            className={`tab-btn ${activeTab === 'borrow' ? 'active' : ''}`}
            onClick={() => setActiveTab('borrow')}
          >
            <span className="tab-icon">📖</span>
            借阅历史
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
          {activeTab === 'borrow' ? <BorrowHistory /> : <WishList />}
        </div>
      </main>
    </div>
  )
}
