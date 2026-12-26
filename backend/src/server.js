import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import http from 'node:http'
import { fileURLToPath } from 'node:url'
import { Server as SocketServer } from 'socket.io'
import { env } from './config/env.js'
import { createTelemetryStore } from './services/telemetryStore.js'
import { createTelemetryController } from './controllers/telemetryController.js'
import { createTelemetryRoutes } from './routes/telemetryRoutes.js'
import { createDeviceMonitor } from './services/deviceMonitor.js'
import { RawTelemetryLog } from './services/rawTelemetryLog.js'
import { registerTelemetrySocket } from './sockets/telemetrySocket.js'

export function createApp({ store, io, now, deviceState = {}, config = env } = {}) {
  const app = express()
  const socketHub = io || { emit() {} }
  const resolvedStore = store
  if (!resolvedStore) throw new Error('A telemetry store is required')

  const rawLog = new RawTelemetryLog()
  const controller = createTelemetryController({
    env: config,
    store: resolvedStore,
    io: socketHub,
    deviceState,
    rawLog,
    now,
  })

  app.use(helmet())
  app.use(cors({ origin: config.clientOrigin }))
  app.use(express.json({ limit: '32kb' }))

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      uptimeSec: Math.floor(process.uptime()),
    })
  })

  app.use('/api', createTelemetryRoutes({ env: config, controller, rawLog }))

  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.too.large') {
      return res.status(413).json({ ok: false, error: 'Request body too large' })
    }
    if (error instanceof SyntaxError && 'body' in error) {
      return res.status(400).json({ ok: false, errors: ['body must be valid JSON'] })
    }
    return res.status(500).json({ ok: false, error: 'Internal server error' })
  })

  return { app, io: socketHub, controller, deviceState, rawLog }
}

async function start() {
  const store = await createTelemetryStore(env.mongoUri)
  const latest = await store.latest()
  const currentTime = Date.now()
  const recentReadings = await store.history({
    from: currentTime - 60 * 60 * 1000,
    to: currentTime,
    limit: 2000,
  })
  const initialDeviceState = {
    lastSeen: latest ? Date.parse(latest.receivedAt) : null,
    lastUptimeSec: latest?.uptimeSec ?? null,
    lastReading: latest,
    readingTimes: recentReadings.map((reading) => Date.parse(reading.receivedAt)),
  }
  const app = express()
  const server = http.createServer(app)
  const io = new SocketServer(server, {
    cors: { origin: env.clientOrigin, methods: ['GET', 'POST'] },
  })
  const backend = createApp({ store, io, deviceState: initialDeviceState })

  app.use(backend.app)

  const deviceState = backend.deviceState
  const getStatus = backend.controller.getStatus
  registerTelemetrySocket(io, store, getStatus)
  const monitor = createDeviceMonitor({
    env,
    io,
    getLastSeen: () => deviceState.lastSeen,
    getStatus,
  })

  server.listen(env.port, () => {
    console.log(`Hydro-Cycling Monitor API running at http://localhost:${env.port}`)
  })

  return { server, io, monitor }
}

const isDirectRun = process.argv[1]
  && fileURLToPath(import.meta.url).replace(/\\/g, '/') === process.argv[1].replace(/\\/g, '/')
if (isDirectRun) {
  start().catch((error) => {
    console.error('[startup] Failed to start backend:', error.message)
    process.exit(1)
  })
}
