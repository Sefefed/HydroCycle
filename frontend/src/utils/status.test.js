import { describe, expect, it } from 'vitest'
import { deriveSystemStatus } from './status.js'

describe('deriveSystemStatus', () => {
  const reading = {
    flowRate: 18.5,
    pressure: 0.42,
    flowSensorOk: true,
    pressureSensorOk: true,
  }

  it('returns waiting data before a first reading', () => {
    expect(deriveSystemStatus(null, { deviceOnline: false }).state).toBe('NO_DATA')
  })

  it('prioritizes offline over sensor and pressure states', () => {
    const status = deriveSystemStatus(
      { ...reading, pressure: 0.2, pressureSensorOk: false },
      { deviceOnline: false, secondsSinceLastReading: 45, lastSeenAt: '2026-12-18T10:24:15Z' },
    )
    expect(status.state).toBe('OFFLINE')
  })

  it('prioritizes sensor fault over low pressure', () => {
    const status = deriveSystemStatus(
      { ...reading, pressure: 0.2, pressureSensorOk: false },
      { deviceOnline: true },
    )
    expect(status.state).toBe('SENSOR_FAULT')
  })

  it('returns low pressure below threshold', () => {
    const status = deriveSystemStatus({ ...reading, pressure: 0.24 }, { deviceOnline: true }, { lowPressureBar: 0.30 })
    expect(status.state).toBe('LOW_PRESSURE')
  })

  it('returns normal for healthy readings', () => {
    const status = deriveSystemStatus(reading, { deviceOnline: true }, { lowPressureBar: 0.30 })
    expect(status.state).toBe('NORMAL')
  })
})
