import { render } from '@testing-library/react'
import { axe } from 'jest-axe'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DashboardPage from './DashboardPage.jsx'

const healthyReading = {
  deviceId: 'IETP-G74-ESP32',
  flowRate: 18.5,
  pressure: 0.42,
  flowSensorOk: true,
  pressureSensorOk: true,
  uptimeSec: 3600,
  wifiRssi: -61,
  receivedAt: '2026-12-24T12:00:00.000Z',
}

const telemetry = {
  latest: healthyReading,
  history: [healthyReading, { ...healthyReading, flowRate: 18.2, pressure: 0.41, receivedAt: '2026-12-24T11:59:58.000Z' }],
  status: {
    deviceOnline: true,
    lastSeenAt: healthyReading.receivedAt,
    secondsSinceLastReading: 0,
    thresholds: { lowPressureBar: 0.30 },
    readingsLastHour: 120,
    rejectedReadingsLastHour: 0,
    deviceRestarts: 0,
  },
  serverConnection: 'connected',
  loading: false,
  error: null,
  retry: vi.fn(),
}

vi.mock('../../../hooks/useTelemetry.js', () => ({
  useTelemetry: () => telemetry,
}))

describe('DashboardPage accessibility', () => {
  beforeEach(() => {
    telemetry.retry.mockClear()
  })

  it('has no serious accessibility violations with live readings', async () => {
    const { container } = render(<DashboardPage />)

    expect(await axe(container)).toHaveNoViolations()
  })
})
