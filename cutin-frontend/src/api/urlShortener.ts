/**
 * API Client for cutin URL Shortener
 * 
 * Provides typed Axios-based functions to interact with the FastAPI backend.
 * All short codes are expected to be prefixed with "cutin" by the backend.
 */

import axios, { type AxiosError, type AxiosInstance } from 'axios'

// ============================================================================
// Configuration
// ============================================================================

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const TIMEOUT = 5000
const SHORT_CODE_PREFIX = 'cutin'

// ============================================================================
// TypeScript Types
// ============================================================================

/**
 * Request payload for creating a shortened URL
 */
export interface UrlCreateRequest {
  long_url: string
  custom_code?: string
}

/**
 * Response shape for URL information from the backend
 */
export interface UrlInfo {
  id: number
  short_code: string
  long_url: string
  created_at: string
  visit_count: number
  short_url: string
}

/**
 * Normalized error type for API failures
 */
export interface ApiError {
  message: string
  statusCode?: number
  raw?: unknown
}

// ============================================================================
// Axios Instance
// ============================================================================

/**
 * Configured Axios instance for all API calls
 */
const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
})

// ============================================================================
// Interceptors
// ============================================================================

// Request interceptor - log requests in development mode
apiClient.interceptors.request.use(
  (config) => {
    if (import.meta.env.DEV) {
      console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`, config.data)
    }
    return config
  },
  (error) => {
    if (import.meta.env.DEV) {
      console.error('[API Request Error]', error)
    }
    return Promise.reject(error)
  }
)

// Response interceptor - log responses and normalize errors
apiClient.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.log(`[API Response] ${response.config.url}`, response.data)
    }
    return response
  },
  (error: AxiosError) => {
    if (import.meta.env.DEV) {
      console.error('[API Response Error]', error.response?.data || error.message)
    }
    return Promise.reject(normalizeError(error))
  }
)

// ============================================================================
// Error Handling
// ============================================================================

/**
 * Normalize Axios errors into a consistent ApiError shape
 */
function normalizeError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ detail?: string }>
    
    return {
      message: axiosError.response?.data?.detail || axiosError.message || 'An unknown error occurred',
      statusCode: axiosError.response?.status,
      raw: error,
    }
  }

  if (error instanceof Error) {
    return {
      message: error.message,
      raw: error,
    }
  }

  return {
    message: 'An unexpected error occurred',
    raw: error,
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Extract the short code from various input formats
 * 
 * Examples:
 * - "cutinabc123" -> "cutinabc123"
 * - "abc123" -> "cutinabc123"
 * - "http://localhost:8000/r/cutinabc123" -> "cutinabc123"
 * - "http://localhost:8000/r/abc123" -> "cutinabc123"
 */
function normalizeShortCode(input: string): string {
  let code = input.trim()

  // If it's a full URL, extract the part after the last "/"
  if (code.startsWith('http://') || code.startsWith('https://')) {
    const parts = code.split('/')
    code = parts[parts.length - 1]
  }

  // Ensure the code has the "cutin" prefix
  if (!code.startsWith(SHORT_CODE_PREFIX)) {
    code = `${SHORT_CODE_PREFIX}${code}`
  }

  return code
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * Check the health status of the backend API
 * 
 * @returns "healthy" if the service is up and running, "unhealthy" otherwise
 * 
 * @example
 * const status = await checkHealth()
 * if (status === "healthy") {
 *   console.log("Backend is ready!")
 * }
 */
export async function checkHealth(): Promise<'healthy' | 'unhealthy'> {
  try {
    const response = await apiClient.get<{ status: string }>('/health')
    
    if (response.status === 200 && response.data.status === 'healthy') {
      return 'healthy'
    }
    
    return 'unhealthy'
  } catch (error) {
    console.error('Health check failed:', error)
    return 'unhealthy'
  }
}

/**
 * Create a shortened URL
 * 
 * @param payload - The URL to shorten and optional custom code
 * @returns The created URL information including the short_url
 * @throws {ApiError} If the request fails (e.g., custom code already taken, invalid URL)
 * 
 * @example
 * try {
 *   const result = await shortenUrl({
 *     long_url: "https://www.example.com/very/long/url",
 *     custom_code: "mylink"  // optional
 *   })
 *   console.log("Short URL:", result.short_url)
 * } catch (error) {
 *   console.error("Failed to shorten URL:", error.message)
 * }
 */
export async function shortenUrl(payload: UrlCreateRequest): Promise<UrlInfo> {
  try {
    const response = await apiClient.post<UrlInfo>('/shorten', payload)
    return response.data
  } catch (error) {
    throw error as ApiError
  }
}

/**
 * Get statistics for a shortened URL
 * 
 * Accepts flexible input formats:
 * - Raw short code: "cutinabc123" or "abc123"
 * - Full short URL: "http://localhost:8000/r/cutinabc123"
 * 
 * The function automatically normalizes the input and adds the "cutin" prefix if needed.
 * 
 * @param shortCodeOrFull - The short code or full short URL
 * @returns URL information including visit count and other statistics
 * @throws {ApiError} If the short code doesn't exist or the request fails
 * 
 * @example
 * // All of these work:
 * const stats1 = await getUrlStats("cutinabc123")
 * const stats2 = await getUrlStats("abc123")
 * const stats3 = await getUrlStats("http://localhost:8000/r/cutinabc123")
 * 
 * console.log(`Visited ${stats1.visit_count} times`)
 */
export async function getUrlStats(shortCodeOrFull: string): Promise<UrlInfo> {
  try {
    const normalizedCode = normalizeShortCode(shortCodeOrFull)
    const response = await apiClient.get<UrlInfo>(`/stats/${normalizedCode}`)
    return response.data
  } catch (error) {
    throw error as ApiError
  }
}

// ============================================================================
// Exports
// ============================================================================

export { apiClient }
export default {
  checkHealth,
  shortenUrl,
  getUrlStats,
}
