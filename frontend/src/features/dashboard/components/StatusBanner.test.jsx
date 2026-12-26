import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import StatusBanner from './StatusBanner.jsx'

describe('StatusBanner', () => {
  const states = [
    { state: 'NORMAL', title: 'Normal', detail: 'Readings are healthy.', tone: 'normal' },
    { state: 'LOW_PRESSURE', title: 'Low pressure', detail: 'Pressure is below the level.', tone: 'low' },
    { state: 'SENSOR_FAULT', title: 'Sensor fault', detail: 'Check the pressure cable.', tone: 'fault' },
    { state: 'OFFLINE', title: 'Device offline', detail: 'No recent reading.', tone: 'offline' },
    { state: 'NO_DATA', title: 'Waiting for data', detail: 'No reading received yet.', tone: 'offline' },
  ]

  it.each(states)('renders the $state label and live status text', ({ title, detail, tone }) => {
    render(<StatusBanner status={{ title, detail, tone }} />)

    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('status')).toHaveClass(`status-banner--${tone}`)
    expect(screen.getByText(title)).toBeInTheDocument()
    expect(screen.getByText(detail)).toBeInTheDocument()
  })
})
