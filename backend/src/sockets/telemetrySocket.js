export function registerTelemetrySocket(io, store, getStatus) {
  io.on('connection', async (socket) => {
    try {
      const latest = await store.latest()
      if (latest) socket.emit('telemetry:new', latest)
    } catch {
      // Store errors are surfaced by REST; connection setup stays available.
    }
    socket.emit('status:update', getStatus())
  })
}
