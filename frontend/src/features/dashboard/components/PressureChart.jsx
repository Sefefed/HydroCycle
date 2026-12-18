import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatLocalTime } from '../../../utils/format.js'
import RangeSelector from './RangeSelector.jsx'

function downsample(data, limit = 600) {
  if (data.length <= limit) return data
  const step = Math.ceil(data.length / limit)
  return data.filter((_, index) => index % step === 0)
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const value = payload[0].value
  return (
    <div className="chart-tooltip">
      <span>{formatLocalTime(label, true)}</span>
      <strong>{value === null ? 'Sensor fault' : `${value.toFixed(2)} bar`}</strong>
    </div>
  )
}

export default function PressureChart({ history, range, onRangeChange, threshold = 0.30 }) {
  const timezone = import.meta.env.VITE_TIMEZONE || 'Africa/Addis_Ababa'
  const data = downsample(history.map((item) => ({
    receivedAt: item.receivedAt,
    pressure: item.pressureSensorOk === false ? null : item.pressure,
  })))
  const values = data.map((item) => item.pressure).filter((value) => typeof value === 'number')
  const summary = values.length
    ? `Pressure between ${Math.min(...values).toFixed(2)} and ${Math.max(...values).toFixed(2)} bar in the selected range.`
    : 'No pressure readings in this time range.'

  return (
    <article className="chart-card">
      <header className="chart-card__head">
        <div>
          <span className="metric-kicker">CHAMBER HEALTH</span>
          <h2>Pressure History</h2>
        </div>
        <RangeSelector value={range} onChange={onRangeChange} />
      </header>
      <p className="chart-summary">{summary}</p>
      {data.length ? (
        <div className="chart-wrap" role="img" aria-label={summary}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
              <XAxis
                dataKey="receivedAt"
                tickFormatter={(value) => formatLocalTime(value, range === '5m', timezone)}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
                tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
              />
              <YAxis
                dataKey="pressure"
                domain={[0, 'auto']}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                label={{ value: 'bar', angle: -90, position: 'insideLeft', fill: 'var(--color-text-muted)', fontSize: 11 }}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine
                y={threshold}
                stroke="#C62828"
                strokeDasharray="6 5"
                label={{ value: `Low-pressure level ${threshold.toFixed(2)} bar`, position: 'insideTopRight', fill: '#C62828', fontSize: 11 }}
              />
              <Line type="monotone" dataKey="pressure" stroke="#12355B" strokeWidth={2.5} dot={false} connectNulls={false} activeDot={{ r: 4, strokeWidth: 2, fill: '#fff' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="chart-empty">No readings in this time range.</div>
      )}
    </article>
  )
}
