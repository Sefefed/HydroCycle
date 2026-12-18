import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatLocalTime } from '../../../utils/format.js'
import RangeSelector from './RangeSelector.jsx'

function downsample(data, limit = 600) {
  if (data.length <= limit) return data
  const step = Math.ceil(data.length / limit)
  return data.filter((_, index) => index % step === 0)
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  const value = payload[0].value
  return (
    <div className="chart-tooltip">
      <span>{formatLocalTime(label, true)}</span>
      <strong>{value === null ? 'Sensor fault' : `${value.toFixed(1)} L/min`}</strong>
    </div>
  )
}

export default function FlowChart({ history, range, onRangeChange }) {
  const timezone = import.meta.env.VITE_TIMEZONE || 'Africa/Addis_Ababa'
  const data = downsample(history.map((item) => ({
    receivedAt: item.receivedAt,
    flowRate: item.flowSensorOk === false ? null : item.flowRate,
  })))
  const values = data.map((item) => item.flowRate).filter((value) => typeof value === 'number')
  const summary = values.length
    ? `Flow between ${Math.min(...values).toFixed(1)} and ${Math.max(...values).toFixed(1)} L/min in the selected range.`
    : 'No flow readings in this time range.'

  return (
    <article className="chart-card">
      <header className="chart-card__head">
        <div>
          <span className="metric-kicker">LIVE TELEMETRY</span>
          <h2>Flow History</h2>
        </div>
        <RangeSelector value={range} onChange={onRangeChange} />
      </header>
      <p className="chart-summary">{summary}</p>
      {data.length ? (
        <div className="chart-wrap" role="img" aria-label={summary}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="flowArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0E7C86" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#0E7C86" stopOpacity={0.02} />
                </linearGradient>
              </defs>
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
                dataKey="flowRate"
                domain={[0, 'auto']}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                label={{ value: 'L/min', angle: -90, position: 'insideLeft', fill: 'var(--color-text-muted)', fontSize: 11 }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="flowRate" stroke="#0E7C86" strokeWidth={2.5} fill="url(#flowArea)" connectNulls={false} activeDot={{ r: 4, strokeWidth: 2, fill: '#fff' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="chart-empty">No readings in this time range.</div>
      )}
    </article>
  )
}
