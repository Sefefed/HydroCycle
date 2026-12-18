import { Icon } from '../../../components/common/Icon.jsx'
import { formatLocalTime, formatSecondsAgo } from '../../../utils/format.js'

export default function ConnectionBar({ latest, status, serverConnection, now }) {
  const deviceOnline = status?.deviceOnline
  const connected = serverConnection === 'connected'
  const timezone = import.meta.env.VITE_TIMEZONE || 'Africa/Addis_Ababa'
  return (
    <section className="connection-bar" aria-label="Device and server connection status">
      <div className={`connection-state ${deviceOnline ? 'is-online' : 'is-offline'}`}>
        <span className="connection-dot" />
        <strong>{deviceOnline ? 'DEVICE ONLINE' : 'DEVICE OFFLINE'}</strong>
      </div>
      <div className="connection-time">
        <span>Last updated {formatLocalTime(latest?.receivedAt, true, timezone)}</span>
        <b>{formatSecondsAgo(latest?.receivedAt, now)}</b>
      </div>
      <div className={`server-state ${connected ? 'is-connected' : 'is-reconnecting'}`}>
        {connected ? <span className="server-dot" /> : <span className="mini-spinner" />}
        {connected ? 'Server: connected' : 'Reconnecting to server…'}
      </div>
    </section>
  )
}
