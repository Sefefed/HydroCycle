import { Icon } from '../../../components/common/Icon.jsx'
import { formatLocalTime, formatNumber } from '../../../utils/format.js'

function latestValidHistory(history, field, sensorOk) {
  if (sensorOk) return history.filter((reading) => typeof reading[field] === 'number')
  return history.filter((reading) => typeof reading[field] === 'number')
}

export default function MetricCard({
  kind,
  title,
  reading,
  history,
  status,
  loading,
  demoMode,
}) {
  const field = kind === 'flow' ? 'flowRate' : 'pressure'
  const sensorOk = kind === 'flow' ? reading?.flowSensorOk !== false : reading?.pressureSensorOk !== false
  const value = reading?.[field]
  const unit = kind === 'flow' ? 'L/min' : 'bar'
  const decimals = kind === 'flow' ? 1 : 2
  const threshold = status?.thresholds?.lowPressureBar ?? 0.30
  const values = latestValidHistory(history, field, sensorOk).map((item) => item[field]).filter((item) => typeof item === 'number')
  const minimum = values.length ? Math.min(...values) : null
  const maximum = values.length ? Math.max(...values) : null
  const previous = values.length > 1 ? values[values.length - 2] : null
  const trend = typeof value === 'number' && typeof previous === 'number' ? value - previous : null
  const offline = status?.deviceOnline === false

  if (loading) {
    return (
      <article className="metric-card">
        <div className="metric-card__head"><span className="metric-kicker">{title}</span></div>
        <div className="metric-skeleton skeleton" />
        <div className="metric-skeleton metric-skeleton--small skeleton" />
      </article>
    )
  }

  if (!reading) {
    return (
      <article className="metric-card">
        <div className="metric-card__head"><span className="metric-kicker">{title}</span></div>
        <div className="metric-no-data">—</div>
        <p className="metric-caption">Waiting for a reading</p>
      </article>
    )
  }

  if (!sensorOk) {
    const lastValid = [...history].reverse().find((item) => typeof item[field] === 'number')
    return (
      <article className={`metric-card metric-card--fault ${offline ? 'is-offline' : ''}`}>
        <div className="metric-card__head">
          <span className="metric-kicker">{title}</span>
          <Icon name="off" size={18} />
        </div>
        <div className="sensor-fault">
          <Icon name="off" size={28} />
          <strong>Sensor disconnected</strong>
        </div>
        <p className="metric-caption">
          {lastValid
            ? `Last valid value: ${formatNumber(lastValid[field], decimals)} ${unit} at ${formatLocalTime(lastValid.receivedAt, true)}`
            : 'No valid sensor reading has been received'}
        </p>
      </article>
    )
  }

  const pressureLow = kind === 'pressure' && typeof value === 'number' && value < threshold
  return (
    <article className={`metric-card ${offline ? 'is-offline' : ''}`}>
      <div className="metric-card__head">
        <span className="metric-kicker">{title}</span>
        <Icon name={kind === 'flow' ? 'flow' : 'gauge'} size={20} />
      </div>
      <div className={`metric-value ${pressureLow ? 'is-low' : ''}`}>
        <strong>{formatNumber(value, decimals)}</strong>
        <span>{unit}</span>
      </div>
      {offline && <span className="last-known">Last known value</span>}
      {demoMode && <span className="metric-demo-label">SIMULATED</span>}
      <div className="metric-trend">
        {trend !== null ? (
          <>
            <span>{trend > 0 ? '▲' : trend < 0 ? '▼' : '◆'} {trend > 0 ? '+' : ''}{formatNumber(trend, decimals)}</span>
            <span>vs 1 min ago</span>
          </>
        ) : (
          <span>Waiting for trend data</span>
        )}
      </div>
      <p className="metric-range">
        {minimum !== null && maximum !== null
          ? `min ${formatNumber(minimum, decimals)} · max ${formatNumber(maximum, decimals)} (selected range)`
          : 'No range data'}
      </p>
      {kind === 'pressure' && (
        <p className="low-pressure-setting">Low-pressure level: {formatNumber(threshold, 2)} bar</p>
      )}
    </article>
  )
}
