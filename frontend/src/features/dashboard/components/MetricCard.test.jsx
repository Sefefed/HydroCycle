import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import MetricCard from './MetricCard.jsx'

describe('MetricCard', () => {
  it('never renders a zero for a faulty sensor', () => {
    render(
      <MetricCard
        kind="pressure"
        title="Chamber pressure"
        reading={{ pressure: null, pressureSensorOk: false, flowSensorOk: true }}
        history={[{ pressure: 0.42, pressureSensorOk: true, receivedAt: '2026-12-18T10:21:08Z' }]}
        status={{ deviceOnline: true, thresholds: { lowPressureBar: 0.30 } }}
        loading={false}
      />,
    )
    expect(screen.getByText('Sensor disconnected')).toBeInTheDocument()
    expect(screen.queryByText('0.00')).not.toBeInTheDocument()
  })

  it('renders a valid pressure reading', () => {
    render(
      <MetricCard
        kind="pressure"
        title="Chamber pressure"
        reading={{ pressure: 0.42, pressureSensorOk: true, flowSensorOk: true }}
        history={[]}
        status={{ deviceOnline: true, thresholds: { lowPressureBar: 0.30 } }}
        loading={false}
      />,
    )
    expect(screen.getByText('0.42')).toBeInTheDocument()
  })

  it('renders a dash rather than zero before the first reading', () => {
    render(
      <MetricCard
        kind="flow"
        title="Water flow rate"
        reading={null}
        history={[]}
        status={{ deviceOnline: false }}
        loading={false}
      />,
    )

    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.queryByText('0.0')).not.toBeInTheDocument()
  })
})
