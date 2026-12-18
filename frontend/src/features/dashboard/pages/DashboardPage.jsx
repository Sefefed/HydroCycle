import { useEffect, useState } from 'react'
import { useTelemetry } from '../../../hooks/useTelemetry.js'
import { deriveSystemStatus } from '../../../utils/status.js'
import { api } from '../../../services/api.js'
import ConnectionBar from '../components/ConnectionBar.jsx'
import StatusBanner from '../components/StatusBanner.jsx'
import MetricCard from '../components/MetricCard.jsx'
import FlowChart from '../components/FlowChart.jsx'
import PressureChart from '../components/PressureChart.jsx'
import DeviceInfo from '../components/DeviceInfo.jsx'
import DemoModeToggle from '../components/DemoModeToggle.jsx'
import SimulatedBadge from '../components/SimulatedBadge.jsx'
import ErrorState from '../components/ErrorState.jsx'

export default function DashboardPage() {
  const [range, setRange] = useState('5m')
  const [demoMode, setDemoMode] = useState(false)
  const [now, setNow] = useState(Date.now())
  const telemetry = useTelemetry(range, demoMode)

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const thresholds = {
    lowPressureBar: telemetry.status?.thresholds?.lowPressureBar ?? 0.30,
  }
  const systemStatus = deriveSystemStatus(telemetry.latest, telemetry.status, thresholds)
  const unreachable = Boolean(telemetry.error)

  return (
    <main className="dashboard-page">
      {demoMode && <SimulatedBadge visible />}
      <div className="dashboard-shell">
        <ConnectionBar
          latest={telemetry.latest}
          status={telemetry.status}
          serverConnection={demoMode ? 'connected' : telemetry.serverConnection}
          now={now}
        />

        {unreachable && !demoMode ? (
          <>
            <ErrorState detail={telemetry.error} onRetry={telemetry.retry} />
            <StatusBanner status={{
              state: 'OFFLINE',
              title: 'Device offline',
              detail: 'Live readings are unavailable until the backend reconnects.',
              tone: 'offline',
            }} />
          </>
        ) : (
          <StatusBanner status={systemStatus} />
        )}

        <section className="metrics-grid" aria-label="Live readings">
          <MetricCard
            kind="flow"
            title="Water flow rate"
            reading={telemetry.latest}
            history={telemetry.history}
            status={telemetry.status}
            loading={telemetry.loading && !demoMode}
            demoMode={demoMode}
          />
          <MetricCard
            kind="pressure"
            title="Chamber pressure"
            reading={telemetry.latest}
            history={telemetry.history}
            status={telemetry.status}
            loading={telemetry.loading && !demoMode}
            demoMode={demoMode}
          />
        </section>

        <section className="charts-grid" aria-label="Telemetry history">
          <FlowChart history={telemetry.history} range={range} onRangeChange={setRange} />
          <PressureChart
            history={telemetry.history}
            range={range}
            onRangeChange={setRange}
            threshold={thresholds.lowPressureBar}
          />
        </section>

        <section className="dashboard-info-grid">
          <DeviceInfo latest={telemetry.latest} history={telemetry.history} />
          <article className="info-card device-health-placeholder">
            <details open>
              <summary>
                <span>Device health</span>
                <span className="details-chevron">⌄</span>
              </summary>
              <dl>
                <div><dt>Last seen</dt><dd>{telemetry.status.lastSeenAt ? new Date(telemetry.status.lastSeenAt).toLocaleString() : '—'}</dd></div>
                <div><dt>Rejected readings</dt><dd>—</dd></div>
                <div><dt>Restarts</dt><dd>—</dd></div>
              </dl>
            </details>
          </article>
        </section>

        <footer className="dashboard-footer">
          <details>
            <summary>
              <span>About this dashboard</span>
              <span className="details-chevron">⌄</span>
            </summary>
            <div className="footer-about">
              <p><strong>Flow</strong> is displayed in litres per minute. <strong>Pressure</strong> is displayed in bar; 1 MPa equals 10 bar.</p>
              <p>Green means normal, red means low pressure, purple means a sensor fault, and grey means offline or waiting for data.</p>
              <p>Pressure readings are gauge pressure (TODO-CONFIRM). The pressure threshold is configurable.</p>
            </div>
          </details>
          <div className="footer-actions">
            <span>Server: <code>{api.apiUrl}</code></span>
            <DemoModeToggle enabled={demoMode} onChange={setDemoMode} highlighted={unreachable} />
          </div>
        </footer>
      </div>
    </main>
  )
}
