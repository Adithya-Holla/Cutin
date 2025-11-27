/**
 * UrlShortenerPanel Component
 * 
 * Provides a complete interface for shortening URLs with the following features:
 * - Form to submit long URLs with optional custom codes
 * - Backend health monitoring
 * - Real-time result display with copy-to-clipboard functionality
 * - Comprehensive error handling and loading states
 * - Formatted metadata display (creation date, visit count, etc.)
 */

import { type FC, useState, useEffect, type FormEvent } from 'react'
import { shortenUrl, checkHealth, type UrlInfo, type ApiError } from '../api/urlShortener'

// ============================================================================
// Component
// ============================================================================

const UrlShortenerPanel: FC = () => {
  // Form state
  const [longUrl, setLongUrl] = useState<string>('')
  const [customCode, setCustomCode] = useState<string>('')
  
  // UI state
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<UrlInfo | null>(null)
  const [hasCopied, setHasCopied] = useState<boolean>(false)
  const [showQR, setShowQR] = useState<boolean>(false)
  
  // Backend health state
  const [backendStatus, setBackendStatus] = useState<'healthy' | 'unhealthy' | 'checking'>('checking')

  // ============================================================================
  // Effects
  // ============================================================================

  /**
   * Check backend health on component mount
   */
  useEffect(() => {
    const performHealthCheck = async () => {
      setBackendStatus('checking')
      const status = await checkHealth()
      setBackendStatus(status)
    }

    performHealthCheck()

    // Optional: Poll health status every 30 seconds
    const interval = setInterval(performHealthCheck, 30000)
    return () => clearInterval(interval)
  }, [])

  /**
   * Reset "Copied!" message after 3 seconds
   */
  useEffect(() => {
    if (hasCopied) {
      const timer = setTimeout(() => setHasCopied(false), 3000)
      return () => clearTimeout(timer)
    }
  }, [hasCopied])

  // ============================================================================
  // Event Handlers
  // ============================================================================

  /**
   * Handle form submission to shorten URL
   */
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    // Validate input
    if (!longUrl.trim()) {
      setError('Please enter a URL to shorten')
      return
    }

    // Reset state
    setIsLoading(true)
    setError(null)
    setResult(null)
    setHasCopied(false)

    try {
      // Call the API
      const response = await shortenUrl({
        long_url: longUrl.trim(),
        custom_code: customCode.trim() || undefined,
      })

      // Success: store result
      setResult(response)
    } catch (err) {
      // Error handling with specific messages based on status code
      const apiError = err as ApiError
      
      if (apiError.statusCode === 400) {
        setError(apiError.message || 'Invalid request. Please check your input.')
      } else if (apiError.statusCode === 429) {
        setError('Rate limit exceeded. Please try again in a minute.')
      } else if (apiError.statusCode && apiError.statusCode >= 500) {
        setError('Server error. Please try again later.')
      } else {
        setError(apiError.message || 'Failed to shorten URL. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  /**
   * Clear form and result
   */
  const handleClear = () => {
    setLongUrl('')
    setCustomCode('')
    setError(null)
    setResult(null)
    setHasCopied(false)
  }

  /**
   * Copy short URL to clipboard
   */
  const handleCopy = async () => {
    if (!result) return

    try {
      await navigator.clipboard.writeText(result.short_url)
      setHasCopied(true)
    } catch (err) {
      console.error('Failed to copy to clipboard:', err)
      setError('Failed to copy to clipboard')
    }
  }

  /**
   * Download QR code
   */
  const handleDownloadQR = () => {
    if (!result) return
    
    const qrUrl = `http://localhost:8000/api/qr/${result.short_code}`
    const link = document.createElement('a')
    link.href = qrUrl
    link.download = `qr-${result.short_code}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // ============================================================================
  // Render Helpers
  // ============================================================================

  /**
   * Render backend health status badge
   */
  const renderHealthBadge = () => {
    const statusClass = backendStatus === 'healthy' 
      ? 'health-badge health-badge-healthy'
      : backendStatus === 'unhealthy'
      ? 'health-badge health-badge-unhealthy'
      : 'health-badge health-badge-checking'

    const statusText = backendStatus === 'healthy'
      ? '● Backend: Online'
      : backendStatus === 'unhealthy'
      ? '● Backend: Offline'
      : '● Backend: Checking...'

    return <div className={statusClass}>{statusText}</div>
  }

  /**
   * Render warning banner if backend is unhealthy
   */
  const renderWarningBanner = () => {
    if (backendStatus !== 'unhealthy') return null

    return (
      <div className="alert alert-error">
        <svg className="alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <path d="M12 9v4M12 17h.01" />
        </svg>
        <div>Backend service is currently unavailable. Please try again later.</div>
      </div>
    )
  }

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
   * Render result card with short URL and metadata
   */
  const renderResult = () => {
    if (!result) return null

    const formattedDate = new Date(result.created_at).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

    return (
      <div className="result-card">
        <div className="result-header">
          <h3 className="result-title">
            <svg className="success-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            Short URL Created!
          </h3>
        </div>

        {hasCopied && (
          <div className="alert alert-success" style={{ marginBottom: 'var(--spacing-lg)' }}>
            <svg className="alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <div>Link copied to clipboard!</div>
          </div>
        )}
        
        <div className="result-url-container">
          <div className="result-label">Your Short URL</div>
          <div className="result-url">
            <a 
              href={result.short_url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="url-text"
            >
              {result.short_url}
            </a>
            
            <button 
              type="button"
              onClick={handleCopy}
              className={`copy-btn ${hasCopied ? 'copied' : ''}`}
            >
              {hasCopied ? (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              </svg>
              Short Code
            </div>
            <div className="stat-value" style={{ fontFamily: 'var(--font-mono)', fontSize: '1.125rem' }}>{result.short_code}</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-label">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
              Visits
            </div>
            <div className="stat-value">{result.visit_count}</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-label">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
              Created
            </div>
            <div className="stat-value" style={{ fontSize: '1rem' }}>{formattedDate}</div>
          </div>
        </div>

        <div className="result-url-container" style={{ marginTop: 'var(--spacing-lg)' }}>
          <div className="result-label">Original URL</div>
          <div className="url-text" style={{ fontSize: '0.875rem', wordBreak: 'break-all' }}>{result.long_url}</div>
        </div>

        {/* QR Code Section */}
        <div style={{ marginTop: 'var(--spacing-lg)' }}>
          <button 
            type="button"
            onClick={() => setShowQR(!showQR)}
            className="btn btn-secondary"
            style={{ width: '100%' }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '20px', height: '20px' }}>
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            {showQR ? 'Hide QR Code' : 'Show QR Code'}
          </button>

          {showQR && (
            <div style={{ 
              marginTop: 'var(--spacing-md)', 
              padding: 'var(--spacing-lg)', 
              background: 'white',
              borderRadius: 'var(--radius-lg)',
              textAlign: 'center'
            }}>
              <img 
                src={`http://localhost:8000/api/qr/${result.short_code}`}
                alt="QR Code"
                style={{ 
                  maxWidth: '100%',
                  height: 'auto',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)'
                }}
              />
              <button 
                type="button"
                onClick={handleDownloadQR}
                className="btn btn-primary"
                style={{ marginTop: 'var(--spacing-md)', width: '100%' }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '20px', height: '20px' }}>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Download QR Code
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ============================================================================
  // Main Render
  // ============================================================================

  return (
    <section className="panel">
      <div className="panel-header">
        <h2 className="panel-title">Shorten a URL</h2>
      </div>

      {renderWarningBanner()}
      {renderError()}

      <form onSubmit={handleSubmit} className="form">
        <div className="form-group">
          <label htmlFor="long-url" className="form-label">Long URL *</label>
          <input
            id="long-url"
            type="url"
            className="form-input"
            placeholder="https://www.example.com/very/long/url/path"
            value={longUrl}
            onChange={(e) => setLongUrl(e.target.value)}
            disabled={isLoading}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="custom-code" className="form-label">
            Custom Code <span className="label-badge">optional</span>
          </label>
          <input
            id="custom-code"
            type="text"
            className="form-input"
            placeholder="mylink"
            value={customCode}
            onChange={(e) => setCustomCode(e.target.value)}
            disabled={isLoading}
            maxLength={20}
          />
          <small className="form-hint">
            <svg className="hint-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </svg>
            The final short code will be prefixed with "cutin"
          </small>
        </div>

        <div style={{ display: 'flex', gap: 'var(--spacing-md)' }}>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isLoading || backendStatus === 'unhealthy'}
            style={{ flex: 1 }}
          >
            {isLoading ? (
              <>
                <div className="spinner" />
                Shortening...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                </svg>
                Shorten URL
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

      {renderResult()}
    </section>
  )
}

export default UrlShortenerPanel
