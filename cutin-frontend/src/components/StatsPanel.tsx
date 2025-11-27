/**
 * StatsPanel Component
 * 
 * Provides an interface for viewing analytics and statistics for shortened URLs.
 * Features:
 * - Flexible input (accepts full URLs or short codes)
 * - Real-time stats fetching from backend
 * - Formatted display of URL metadata and visit statistics
 * - Traffic insights based on visit count
 * - Error handling with user-friendly messages
 */

import { type FC, useState, type FormEvent } from 'react'
import { getUrlStats, type UrlInfo, type ApiError } from '../api/urlShortener'

// ============================================================================
// Component
// ============================================================================

const StatsPanel: FC = () => {
  // Form state
  const [inputValue, setInputValue] = useState<string>('')
  
  // UI state
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<UrlInfo | null>(null)

  // ============================================================================
  // Event Handlers
  // ============================================================================

  /**
   * Handle form submission to fetch URL statistics
   */
  const handleFetchStats = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    // Validate input
    if (!inputValue.trim()) {
      setError('Please enter a short URL or code')
      return
    }

    // Reset state
    setIsLoading(true)
    setError(null)
    setStats(null)

    try {
      // Call the API with flexible input (handles both URLs and codes)
      const response = await getUrlStats(inputValue.trim())
      
      // Success: store stats
      setStats(response)
    } catch (err) {
      // Error handling with specific messages based on status code
      const apiError = err as ApiError
      
      if (apiError.statusCode === 404) {
        setError('No such short URL found. Please check your input and try again.')
      } else if (apiError.statusCode && apiError.statusCode >= 500) {
        setError('Server error. Please try again later.')
      } else {
        setError(apiError.message || 'Failed to fetch stats. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  /**
   * Clear input and results
   */
  const handleClear = () => {
    setInputValue('')
    setError(null)
    setStats(null)
  }

  // ============================================================================
  // Render Helpers
  // ============================================================================

  /**
   * Render error message
   */
  const renderError = () => {
    if (!error) return null

    return (
      <div className="alert alert-error">
        <svg className="alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="m15 9-6 6M9 9l6 6" />
        </svg>
        <div>{error}</div>
      </div>
    )
  }

  /**
   * Generate traffic insights based on visit count
   */
  const getTrafficInsight = (visitCount: number) => {
    if (visitCount === 0) {
      return {
        type: 'info' as const,
        message: "This link hasn't been visited yet"
      }
    } else if (visitCount < 10) {
      return {
        type: 'warning' as const,
        message: 'This link has low traffic'
      }
    } else if (visitCount < 50) {
      return {
        type: 'success' as const,
        message: 'This link has moderate traffic'
      }
    } else if (visitCount < 100) {
      return {
        type: 'warning' as const,
        message: 'This link is popular'
      }
    } else {
      return {
        type: 'success' as const,
        message: 'This link is very popular!'
      }
    }
  }

  /**
   * Render statistics display
   */
  const renderStats = () => {
    if (!stats) return null

    const formattedDate = new Date(stats.created_at).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

    const trafficInsight = getTrafficInsight(stats.visit_count)
    const daysOld = Math.ceil((Date.now() - new Date(stats.created_at).getTime()) / (1000 * 60 * 60 * 24))
    const avgVisitsPerDay = stats.visit_count > 0 
      ? (stats.visit_count / Math.max(1, daysOld)).toFixed(2)
      : '0'

    return (
      <div className="result-card">
        {/* Traffic Insight Alert */}
        <div className={`alert alert-${trafficInsight.type}`}>
          <svg className="alert-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p className="alert-message">{trafficInsight.message}</p>
          </div>
        </div>

        {/* Short URL Display */}
        <div className="result-url-container">
          <div className="result-label">Short URL</div>
          <div className="result-url-content">
            <a 
              href={stats.short_url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="result-url"
            >
              {stats.short_url}
            </a>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Original URL</div>
            <div className="stat-value" style={{ wordBreak: 'break-all' }}>{stats.long_url}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Short Code</div>
            <div className="stat-value" style={{ fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}>
              {stats.short_code}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Total Visits</div>
            <div className="stat-value" style={{ fontSize: '2rem', color: 'var(--primary)' }}>
              {stats.visit_count.toLocaleString()}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Created</div>
            <div className="stat-value" style={{ fontSize: '0.9rem' }}>{formattedDate}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Link ID</div>
            <div className="stat-value">#{stats.id}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Avg. Visits/Day</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>{avgVisitsPerDay}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Link Age</div>
            <div className="stat-value">{daysOld} {daysOld === 1 ? 'day' : 'days'}</div>
          </div>
        </div>
      </div>
    )
  }

  // ============================================================================
  // Main Render
  // ============================================================================

  return (
    <section className="panel">
      <h2 className="panel-title">View URL Analytics</h2>

      {renderError()}

      <form onSubmit={handleFetchStats} className="form">
        <div className="form-group">
          <label htmlFor="stats-input" className="form-label">Short URL or Code</label>
          <input
            id="stats-input"
            type="text"
            className="form-input"
            placeholder="http://localhost:8000/r/cutinabc123 or cutinabc123"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={isLoading}
          />
          <small className="form-hint">
            <svg className="hint-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </svg>
            You can paste the full cutin URL or just the short code
          </small>
        </div>

        <div style={{ display: 'flex', gap: 'var(--spacing-md)' }}>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isLoading}
            style={{ flex: 1 }}
          >
            {isLoading ? (
              <>
                <div className="spinner" />
                Loading stats...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 3v18h18" />
                  <path d="m19 9-5 5-4-4-3 3" />
                </svg>
                Fetch Stats
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="btn btn-secondary"
            disabled={isLoading}
          >
            Clear
          </button>
        </div>
      </form>

      {renderStats()}
    </section>
  )
}

export default StatsPanel
