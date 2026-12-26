import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../services/api.js'
import { telemetrySocket } from '../services/socket.js'

export function mergeHistory(existing, incoming, limit = 2000) {
  const byTime = new Map()
  ;[...existing, ...incoming].forEach((reading) => {
    if (!reading?.receivedAt) return
    byTime.set(reading.receivedAt, reading)
  })
  return [...byTime.values()]
    .sort((left, right) => new Date(left.receivedAt) - new Date(right.receivedAt))
    .slice(-limit)
}

export function useTelemetry(range = '5m', demoMode = false) {
  const [latest, setLatest] = useState(null)
  const [history, setHistory] = useState([])
  const [status, setStatus] = useState({
    deviceOnline: false,
    lastSeenAt: null,
    secondsSinceLastReading: null,
    thresholds: { lowPressureBar: 0.30 },
    readingsLastHour: 0,
    rejectedReadingsLastHour: 0,
    deviceRestarts: 0,
  })
  const [serverConnection, setServerConnection] = useState('connecting')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const historyRange = useMemo(() => {
    const duration = range === '1h' ? 60 * 60 * 1000 : range === '24h' ? 24 * 60 * 60 * 1000 : 5 * 60 * 1000
    return { duration, limit: range === '24h' ? 2000 : 600 }
  }, [range])

  const load = useCallback(async () => {
    if (demoMode) {
      setLoading(false)
      setError(null)
      setServerConnection('connected')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const to = new Date()
      const from = new Date(to.getTime() - historyRange.duration)
      const [historyResult, latestResult, statusResult] = await Promise.all([
        api.getHistory({ from: from.toISOString(), to: to.toISOString(), limit: historyRange.limit }),
        api.getLatest().catch((latestError) => latestError.message === 'No readings received yet' ? null : Promise.reject(latestError)),
        api.getStatus(),
      ])
      setHistory(Array.isArray(historyResult) ? mergeHistory([], historyResult, 2000) : [])
      setLatest(latestResult)
      setStatus(statusResult)
      setServerConnection('connected')
    } catch (loadError) {
      setError(loadError.message)
      setServerConnection('disconnected')
    } finally {
      setLoading(false)
    }
  }, [historyRange, demoMode])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (demoMode) {
      setLoading(false)
      setError(null)
      setServerConnection('connected')
      const demoReadingTimes = []
      const generate = () => {
        const now = new Date()
        const currentTime = now.getTime()
        demoReadingTimes.push(currentTime)
        while (demoReadingTimes.length && demoReadingTimes[0] < currentTime - 60 * 60 * 1000) {
          demoReadingTimes.shift()
        }
        const reading = {
          deviceId: 'IETP-G74-ESP32',
          flowRate: Number((18.2 + Math.sin(Date.now() / 9000) * 1.2 + Math.random() * 0.4).toFixed(1)),
          pressure: Number((0.44 + Math.sin(Date.now() / 13000) * 0.04 + Math.random() * 0.02).toFixed(2)),
          flowSensorOk: true,
          pressureSensorOk: true,
          uptimeSec: 3720,
          wifiRssi: -61,
          receivedAt: now.toISOString(),
        }
        setLatest(reading)
        setHistory((current) => mergeHistory(current, [reading], 2000))
        setStatus({
          deviceOnline: true,
          lastSeenAt: now.toISOString(),
          secondsSinceLastReading: 0,
          thresholds: { lowPressureBar: 0.30 },
          readingsLastHour: demoReadingTimes.length,
          rejectedReadingsLastHour: 0,
          deviceRestarts: 0,
        })
      }
      generate()
      const timer = setInterval(generate, 2000)
      return () => clearInterval(timer)
    }
  }, [demoMode])

  useEffect(() => {
    if (demoMode) return undefined
    const onTelemetry = (reading) => {
      setLatest(reading)
      setHistory((current) => mergeHistory(current, [reading], 2000))
    }
    const onStatus = (nextStatus) => setStatus((current) => ({ ...current, ...nextStatus }))
    const onConnect = () => {
      setServerConnection('connected')
      load()
    }
    const onDisconnect = () => setServerConnection('reconnecting')

    telemetrySocket.on('telemetry:new', onTelemetry)
    telemetrySocket.on('status:update', onStatus)
    telemetrySocket.on('connect', onConnect)
    telemetrySocket.on('disconnect', onDisconnect)

    return () => {
      telemetrySocket.off('telemetry:new', onTelemetry)
      telemetrySocket.off('status:update', onStatus)
      telemetrySocket.off('connect', onConnect)
      telemetrySocket.off('disconnect', onDisconnect)
    }
  }, [demoMode, load])

  const retry = useCallback(() => {
    load()
  }, [load])

  return { latest, history, status, serverConnection, loading, error, retry }
}
