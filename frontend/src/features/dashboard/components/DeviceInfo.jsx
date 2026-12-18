import { formatUptime, rssiLabel } from '../../../utils/format.js'

export default function DeviceInfo({ latest, history }) {
  return (
    <article className="info-card">
      <details open>
        <summary>
          <span>Device info</span>
          <span className="details-chevron">⌄</span>
        </summary>
        <dl>
          <div><dt>Device ID</dt><dd>{latest?.deviceId || 'IETP-G74-ESP32'}</dd></div>
          <div><dt>Wi-Fi</dt><dd>{latest?.wifiRssi ?? '—'} dBm <small>{rssiLabel(latest?.wifiRssi)}</small></dd></div>
          <div><dt>Uptime</dt><dd>{formatUptime(latest?.uptimeSec)}</dd></div>
          <div><dt>Session</dt><dd>{history.length} readings</dd></div>
        </dl>
      </details>
    </article>
  )
}
