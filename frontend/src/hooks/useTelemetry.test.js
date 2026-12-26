import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  listeners: {},
  getHistory: vi.fn(),
  getLatest: vi.fn(),
  getStatus: vi.fn(),
}))

vi.mock('../services/api.js', () => ({
  api: {
    getHistory: mocks.getHistory,
    getLatest: mocks.getLatest,
    getStatus: mocks.getStatus,
  },
}))

vi.mock('../services/socket.js', () => ({
  telemetrySocket: {
    on: vi.fn((event, listener) => { mocks.listeners[event] = listener }),
    off: vi.fn((event, listener) => {
      if (mocks.listeners[event] === listener) delete mocks.listeners[event]
    }),
  },
}))

import { mergeHistory, useTelemetry } from './useTelemetry.js'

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

  it('keeps the newest 2000 samples after 10 minutes of 2-second arrivals', () => {
    const start = Date.UTC(2026, 0, 1)
    let history = Array.from({ length: 2000 }, (_, index) => ({
      receivedAt: new Date(start + index * 2000).toISOString(),
      flowRate: index,
    }))

    for (let index = 0; index < 300; index += 1) {
      const receivedAt = new Date(start + (2000 + index) * 2000).toISOString()
      history = mergeHistory(history, [{ receivedAt, flowRate: index }], 2000)
    }

    expect(history).toHaveLength(2000)
    expect(history[0].receivedAt).toBe(new Date(start + 300 * 2000).toISOString())
    expect(history.at(-1).receivedAt).toBe(new Date(start + 2299 * 2000).toISOString())
  })
})

describe('useTelemetry reconnect handling', () => {
  beforeEach(() => {
    mocks.listeners = {}
    mocks.getHistory.mockResolvedValue([])
    mocks.getLatest.mockResolvedValue(null)
    mocks.getStatus.mockResolvedValue({
      deviceOnline: true,
      thresholds: { lowPressureBar: 0.30 },
    })
  })

  it('resynchronizes history and status after the socket reconnects', async () => {
    const { result } = renderHook(() => useTelemetry())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(mocks.getHistory).toHaveBeenCalledTimes(1)

    act(() => mocks.listeners.disconnect())
    expect(result.current.serverConnection).toBe('reconnecting')

    act(() => mocks.listeners.connect())
    await waitFor(() => expect(mocks.getHistory).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(result.current.serverConnection).toBe('connected'))
  })
})
