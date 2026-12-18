const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')

async function request(path, { timeoutMs = 5000 } = {}) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(`${API_URL}${path}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) {
      throw new Error(response.status === 404 ? 'No readings received yet' : `Server returned ${response.status}`)
    }
    return await response.json()
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('Cannot reach the server')
    if (error.message === 'Failed to fetch') throw new Error('Cannot reach the server')
    throw error
  } finally {
    clearTimeout(timeout)
  }
}

export const api = {
  getLatest: () => request('/api/telemetry/latest'),
  getHistory: ({ from, to, limit = 200 } = {}) => {
    const params = new URLSearchParams()
    if (from) params.set('from', from)
    if (to) params.set('to', to)
    params.set('limit', String(limit))
    return request(`/api/telemetry/history?${params}`)
  },
  getStatus: () => request('/api/system/status'),
  apiUrl: API_URL,
}
