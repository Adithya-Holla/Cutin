import { type FC, useState } from 'react'
import './App.css'
import UrlShortenerPanel from './components/UrlShortenerPanel'
import StatsPanel from './components/StatsPanel'

const App: FC = () => {
  const [activeTab, setActiveTab] = useState<'shorten' | 'stats'>('shorten')

  return (
    <div className="app">
      {/* Navigation */}
      <nav className="navbar">
        <div className="nav-container">
          <div className="nav-brand">
            <svg className="logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
            <span className="logo-text">cutin</span>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="hero">
        <div className="hero-container">
          <div className="hero-badge">
            <svg className="badge-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span>Fast & Reliable</span>
          </div>
          <h1 className="hero-title">
            Shorten URLs.<br />
            <span className="gradient-text">Track Performance.</span>
          </h1>
          <p className="hero-subtitle">
            Create short, memorable links in seconds. Track clicks, analyze traffic, 
            and optimize your content strategy with powerful analytics.
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        <div className="content-container">
          {/* Tab Navigation */}
          <div className="tabs">
            <button 
              className={`tab ${activeTab === 'shorten' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('shorten')}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              </svg>
              Shorten URL
            </button>
            <button 
              className={`tab ${activeTab === 'stats' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('stats')}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 3v18h18" />
                <path d="m19 9-5 5-4-4-3 3" />
              </svg>
              Analytics
            </button>
          </div>

          {/* Tab Content */}
          <div className="tab-content">
            {activeTab === 'shorten' ? <UrlShortenerPanel /> : <StatsPanel />}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-container">
          <p className="footer-text">
            Built with <span className="heart">❤</span> using React & FastAPI
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
