import assert from 'node:assert/strict'
import { createServer as createHttpServer } from 'node:http'
import { createServer } from 'node:net'
import { deriveSystemStatus } from '../frontend/src/utils/status.js'
import './testEnvironment.js'

const [{ createApp }, { MemoryTelemetryStore }] = await Promise.all([
  import('../backend/src/server.js'),
  import('../backend/src/services/telemetryStore.js'),
])

async function findAvailablePort() {
  const server = createServer()
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const { port } = server.address()
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  return port
}

async function postTelemetry(baseUrl, apiKey, reading) {
  const response = await fetch(`${baseUrl}/api/telemetry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
    body: JSON.stringify(reading),
    signal: AbortSignal.timeout(3000),
  })
  return { status: response.status, body: await response.json() }
}

async function main() {
  const port = await findAvailablePort()
  const apiKey = 'hydrocycle-smoke-device-key'
  const socketEvents = []
  const config = {
    port,
    mongoUri: '',
    deviceApiKey: apiKey,
    adminKey: 'hydrocycle-smoke-admin-key',
    deviceIds: ['SMOKE-ESP32'],
    clientOrigin: 'http://localhost:5173',
    lowPressureBar: 0.30,
    offlineSeconds: 30,
    maxFlowLpm: 100,
    acceptNumericStrings: false,
    calibrationEnabled: false,
  }
  const backend = createApp({
    store: new MemoryTelemetryStore(),
    io: { emit(event, payload) { socketEvents.push({ event, payload }) } },
    config,
  })
  const server = createHttpServer(backend.app)
  const baseUrl = `http://127.0.0.1:${port}`

  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject)
      server.listen(port, '127.0.0.1', resolve)
    })
    const health = await fetch(`${baseUrl}/api/health`)
    assert.equal(health.status, 200)
    assert.equal((await health.json()).status, 'ok')

    const normal = {
      deviceId: 'SMOKE-ESP32',
      flowRate: 18.5,
      pressure: 0.42,
      flowSensorOk: true,
      pressureSensorOk: true,
      uptimeSec: 10,
      wifiRssi: -61,
    }
    assert.equal((await postTelemetry(baseUrl, apiKey, normal)).status, 201)

    const lowPressure = { ...normal, pressure: 0.24, uptimeSec: 11 }
    assert.equal((await postTelemetry(baseUrl, apiKey, lowPressure)).status, 201)
    const lowLatest = await (await fetch(`${baseUrl}/api/telemetry/latest`)).json()
    const lowStatus = await (await fetch(`${baseUrl}/api/system/status`)).json()
    assert.equal(deriveSystemStatus(lowLatest, lowStatus).state, 'LOW_PRESSURE')

    const faulty = {
      ...normal,
      flowRate: null,
      flowSensorOk: false,
      uptimeSec: 12,
    }
    assert.equal((await postTelemetry(baseUrl, apiKey, faulty)).status, 201)
    const faultLatest = await (await fetch(`${baseUrl}/api/telemetry/latest`)).json()
    const faultStatus = await (await fetch(`${baseUrl}/api/system/status`)).json()
    assert.equal(faultLatest.flowRate, null)
    assert.equal(faultLatest.flowSensorOk, false)
    assert.equal(deriveSystemStatus(faultLatest, faultStatus).state, 'SENSOR_FAULT')
    assert.equal(faultStatus.deviceOnline, true)

    const invalid = await postTelemetry(baseUrl, apiKey, { ...normal, flowRate: -1, uptimeSec: 13 })
    assert.equal(invalid.status, 400)
    assert.ok(invalid.body.errors.some((error) => error.includes('flowRate')))

    const unauthorized = await fetch(`${baseUrl}/api/telemetry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(normal),
    })
    assert.equal(unauthorized.status, 401)

    const history = await (await fetch(`${baseUrl}/api/telemetry/history?limit=10`)).json()
    assert.equal(history.length, 3)
    assert.deepEqual(history.map((reading) => reading.uptimeSec), [10, 11, 12])
    const afterInvalid = await (await fetch(`${baseUrl}/api/system/status`)).json()
    assert.equal(afterInvalid.readingsLastHour, 3)
    assert.equal(afterInvalid.rejectedReadingsLastHour, 1)
    assert.ok(socketEvents.some(({ event }) => event === 'telemetry:new'))

    console.log('Smoke test passed: normal, low-pressure, sensor-fault, invalid, auth, latest/history, and status checks.')
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
}

main().catch((error) => {
  console.error(`Smoke test failed: ${error.message}`)
  process.exitCode = 1
})
