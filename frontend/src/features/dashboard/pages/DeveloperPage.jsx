import { useEffect, useState } from 'react'
import { api } from '../../../services/api.js'
import { telemetrySocket } from '../../../services/socket.js'

export default function DeveloperPage() {
  const [adminKeyInput, setAdminKeyInput] = useState('')
  const [adminKey, setAdminKey] = useState('')
  const [entries, setEntries] = useState([])
  const [error, setError] = useState('')
  const [socketConnected, setSocketConnected] = useState(telemetrySocket.connected)
  const [latencyMs, setLatencyMs] = useState(null)

  useEffect(() => {
    const connected = () => setSocketConnected(true)
    const disconnected = () => setSocketConnected(false)
    const onTelemetry = (reading) => {
      const receivedAtMs = Date.parse(reading?.receivedAt)
      setLatencyMs(Number.isFinite(receivedAtMs) ? Math.max(0, Date.now() - receivedAtMs) : null)
    }

    telemetrySocket.on('connect', connected)
    telemetrySocket.on('disconnect', disconnected)
    telemetrySocket.on('telemetry:new', onTelemetry)
    setSocketConnected(telemetrySocket.connected)
    return () => {
      telemetrySocket.off('connect', connected)
      telemetrySocket.off('disconnect', disconnected)
      telemetrySocket.off('telemetry:new', onTelemetry)
    }
  }, [])

  useEffect(() => {
    if (!adminKey) return undefined
    let active = true
    let requestController
    let timer

    async function refresh() {
      requestController?.abort()
      requestController = new AbortController()
      try {
        const response = await fetch(`${api.apiUrl}/api/telemetry/raw-log?limit=20`, {
          headers: { Accept: 'application/json', 'x-admin-key': adminKey },
          signal: requestController.signal,
        })
        if (response.status === 401) {
          if (active) {
            clearInterval(timer)
            requestController = null
            setAdminKeyInput('')
            setError('Admin key was rejected.')
            setAdminKey('')
          }
          return
        }
        if (!response.ok) throw new Error(`Raw log request failed (${response.status}).`)
        const result = await response.json()
        if (active) {
          setEntries(result.entries)
          setError('')
        }
      } catch (requestError) {
        if (active && requestError.name !== 'AbortError') setError(requestError.message)
      }
    }

    refresh()
    timer = setInterval(refresh, 5000)
    return () => {
      active = false
      clearInterval(timer)
      requestController?.abort()
    }
  }, [adminKey])

  function submit(event) {
    event.preventDefault()
    setEntries([])
    setError('')
    setAdminKey(adminKeyInput)
  }

  return (
    <main className="developer-page">
      <div className="developer-shell">
        <header className="developer-heading">
          <span className="calculator-overline">LOCAL DIAGNOSTICS</span>
          <h1>Developer diagnostics</h1>
          <p>Raw telemetry is in-memory and protected by the backend admin key. The key is used only for this page session and is not saved.</p>
        </header>

        <section className="developer-grid" aria-label="Connection diagnostics">
          <article className="developer-card">
            <span>Browser socket</span>
            <strong className={socketConnected ? 'is-connected' : 'is-disconnected'}>
              {socketConnected ? 'Connected' : 'Disconnected'}
            </strong>
          </article>
          <article className="developer-card">
            <span>Last reading arrival latency</span>
            <strong>{latencyMs === null ? '—' : `${latencyMs} ms`}</strong>
          </article>
        </section>

        <section className="developer-card raw-log-card" aria-label="Recent raw telemetry log">
          <h2>Recent raw messages</h2>
          <form className="developer-auth-form" onSubmit={submit}>
            <label htmlFor="admin-key">Backend admin key</label>
            <input
              id="admin-key"
              type="password"
              autoComplete="off"
              value={adminKeyInput}
              onChange={(event) => setAdminKeyInput(event.target.value)}
            />
            <button type="submit" className="button button--primary">Load protected log</button>
          </form>
          {error && <p className="developer-error" role="alert">{error}</p>}
          {adminKey && !error && <p className="developer-caption" role="status">Refreshing every 5 seconds · {entries.length} entries</p>}
          {entries.length > 0 && (
            <ol className="raw-log-list">
              {entries.map((entry, index) => (
                <li key={`${entry.receivedAt}-${index}`}>
                  <div className="raw-log-meta">
                    <time dateTime={entry.receivedAt}>{entry.receivedAt}</time>
                    <strong className={`raw-log-outcome is-${entry.outcome}`}>{entry.outcome}</strong>
                  </div>
                  {entry.errors.length > 0 && <p>{entry.errors.join('; ')}</p>}
                  <pre>{JSON.stringify(entry.payload, null, 2)}</pre>
                </li>
              ))}
            </ol>
          )}
          {adminKey && !error && entries.length === 0 && <p className="developer-caption">No raw messages have been recorded yet.</p>}
        </section>
      </div>
    </main>
  )
}
