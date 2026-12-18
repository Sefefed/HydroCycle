import { describe, expect, it } from 'vitest'
import { formatNumber, formatUptime, rssiLabel, formatSecondsAgo } from './format.js'

describe('format helpers', () => {
  it('formats numbers and null values safely', () => {
    expect(formatNumber(18.54, 1)).toBe('18.5')
    expect(formatNumber(null, 1)).toBe('—')
  })

  it('formats uptime', () => {
    expect(formatUptime(3720)).toBe('1 h 02 min')
  })

  it('labels RSSI strengths', () => {
    expect(rssiLabel(-61)).toBe('Good')
    expect(rssiLabel(-80)).toBe('Weak')
  })

  it('formats seconds ago', () => {
    expect(formatSecondsAgo('2026-12-18T10:29:56Z', new Date('2026-12-18T10:29:59Z').getTime())).toBe('3 s ago')
  })
})
