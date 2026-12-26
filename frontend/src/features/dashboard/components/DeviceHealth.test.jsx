import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import DeviceHealth from './DeviceHealth.jsx'

describe('DeviceHealth', () => {
  it('shows health counters and an accessible RSSI trend', () => {
    render(
      <DeviceHealth
        history={[
          { wifiRssi: -65 },
          { wifiRssi: -61 },
        ]}
        status={{
          lastSeenAt: '2026-12-24T11:00:00Z',
          readingsLastHour: 31,
          rejectedReadingsLastHour: 2,
          deviceRestarts: 1,
        }}
      />,
    )

    expect(screen.getByText('31')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('-61 dBm · Good')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Recent Wi-Fi signal trend, 2 samples/ })).toBeInTheDocument()
  })
})
