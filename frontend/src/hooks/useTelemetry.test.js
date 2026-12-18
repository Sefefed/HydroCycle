import { describe, expect, it } from 'vitest'
import { mergeHistory } from './useTelemetry.js'

describe('mergeHistory', () => {
  it('sorts readings, removes duplicates, and respects the cap', () => {
    const existing = [
      { receivedAt: '2026-12-18T10:00:01Z', flowRate: 18 },
      { receivedAt: '2026-12-18T10:00:02Z', flowRate: 19 },
    ]
    const incoming = [
      { receivedAt: '2026-12-18T10:00:02Z', flowRate: 20 },
      { receivedAt: '2026-12-18T10:00:03Z', flowRate: 21 },
    ]
    const merged = mergeHistory(existing, incoming, 2)
    expect(merged).toHaveLength(2)
    expect(merged[0].flowRate).toBe(20)
    expect(merged[1].flowRate).toBe(21)
  })
})
