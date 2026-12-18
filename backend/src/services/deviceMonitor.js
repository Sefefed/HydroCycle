export function createDeviceMonitor({ env, io, getLastSeen, getStatus, now = () => Date.now() }) {
  let previousOnline = null

  function poll() {
    const lastSeen = getLastSeen()
    const secondsSince = lastSeen ? Math.max(0, Math.floor((now() - lastSeen) / 1000)) : null
    const deviceOnline = lastSeen ? secondsSince <= env.offlineSeconds : false
    const status = getStatus({
      deviceOnline,
      lastSeenAt: lastSeen ? new Date(lastSeen).toISOString() : null,
      secondsSinceLastReading: secondsSince,
      thresholds: { lowPressureBar: env.lowPressureBar },
    })

    if (deviceOnline !== previousOnline) {
      io.emit('status:update', status)
      previousOnline = deviceOnline
    }
  }

  const interval = setInterval(poll, 5000)
  const heartbeat = setInterval(() => {
    io.emit('status:update', getStatus())
  }, 10000)

  return {
    poll,
    stop() {
      clearInterval(interval)
      clearInterval(heartbeat)
    },
  }
}
