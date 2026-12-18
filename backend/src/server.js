import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import http from 'node:http'
import { Server as SocketServer } from 'socket.io'
import { env } from './config/env.js'

const app = express()
const server = http.createServer(app)
const io = new SocketServer(server, {
  cors: { origin: env.clientOrigin, methods: ['GET', 'POST'] },
})

app.use(helmet())
app.use(cors({ origin: env.clientOrigin }))
app.use(express.json({ limit: '32kb' }))

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    uptimeSec: Math.floor(process.uptime()),
  })
})

io.on('connection', (socket) => {
  socket.emit('status:update', {
    deviceOnline: false,
    lastSeenAt: null,
    secondsSinceLastReading: null,
    thresholds: { lowPressureBar: env.lowPressureBar },
  })
})

server.listen(env.port, () => {
  console.log(`Hydro-Cycling Monitor API running at http://localhost:${env.port}`)
})
