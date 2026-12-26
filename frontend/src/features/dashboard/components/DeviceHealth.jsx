import { formatLocalTime, rssiLabel } from '../../../utils/format.js'

const DISPLAY_TIMEZONE = import.meta.env.VITE_TIMEZONE || 'Africa/Addis_Ababa'

function getRssiPoints(history) {
  return history
    .filter((reading) => Number.isFinite(reading.wifiRssi))
    .slice(-30)
    .map((reading) => reading.wifiRssi)
}

function sparklinePoints(values) {
  if (!values.length) return ''
  const minimum = Math.min(...values)
  const maximum = Math.max(...values)
  const spread = maximum - minimum || 1
  return values.map((value, index) => {
    const x = values.length === 1 ? 50 : (index / (values.length - 1)) * 100
    const y = 28 - ((value - minimum) / spread) * 24
    return `${x},${y}`
  }).join(' ')
}

export default function DeviceHealth({ history, status }) {
  const rssiValues = getRssiPoints(history)
  const lastSeen = status?.lastSeenAt

  return (
    <article className="info-card device-health-card">
      <details open>
        <summary>
          <span>Device health</span>
          <span className="details-chevron">⌄</span>
        </summary>
        <dl>
          <div><dt>Last seen</dt><dd>{lastSeen ? formatLocalTime(lastSeen, true, DISPLAY_TIMEZONE) : '—'}</dd></div>
          <div><dt>Readings last hour</dt><dd>{status?.readingsLastHour ?? 0}</dd></div>
          <div><dt>Rejected last hour</dt><dd>{status?.rejectedReadingsLastHour ?? 0}</dd></div>
          <div><dt>Device restarts</dt><dd>{status?.deviceRestarts ?? 0}</dd></div>
          <div className="rssi-health-row">
            <dt>Wi-Fi trend</dt>
            <dd>
              <span>{rssiValues.length ? `${rssiValues.at(-1)} dBm · ${rssiLabel(rssiValues.at(-1))}` : 'No signal samples yet'}</span>
              <svg
                className="rssi-sparkline"
                viewBox="0 0 100 32"
                role="img"
                aria-label={rssiValues.length ? `Recent Wi-Fi signal trend, ${rssiValues.length} samples` : 'No Wi-Fi signal trend yet'}
              >
                {rssiValues.length > 1 && <polyline points={sparklinePoints(rssiValues)} />}
              </svg>
            </dd>
          </div>
        </dl>
      </details>
    </article>
  )
}
