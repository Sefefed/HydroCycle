import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../../src/server.js'
import { MemoryTelemetryStore } from '../../src/services/telemetryStore.js'
import { env } from '../../src/config/env.js'

function buildTestServer(config = env) {
  const store = new MemoryTelemetryStore()
  const clock = { now: 1734500000000 }
  const socketEvents = []
  const io = { emit(event, payload) { socketEvents.push({ event, payload }) } }
  const backend = createApp({
    store,
    io,
    config,
    now: () => clock.now,
  })
  return { store, clock, socketEvents, backend, app: backend.app }
}

const validReading = {
  deviceId: 'IETP-G74-ESP32',
  flowRate: 18.5,
  pressure: 0.42,
  flowSensorOk: true,
  pressureSensorOk: true,
  uptimeSec: 3600,
  wifiRssi: -61,
}

test('health endpoint responds', async () => {
  const { app } = buildTestServer()
  const response = await request(app).get('/api/health')
  assert.equal(response.status, 200)
  assert.equal(response.body.status, 'ok')
})

test('CORS uses the application configuration supplied to createApp', async () => {
  const origin = 'http://dashboard.example.test'
  const { app } = buildTestServer({ ...env, clientOrigin: origin })
  const response = await request(app)
    .options('/api/health')
    .set('Origin', origin)
    .set('Access-Control-Request-Method', 'GET')

  assert.equal(response.headers['access-control-allow-origin'], origin)
})

test('security headers are present and oversized JSON bodies receive 413', async () => {
  const { app } = buildTestServer()
  const response = await request(app)
    .post('/api/telemetry')
    .set('Content-Type', 'application/json')
    .send({ payload: 'x'.repeat(34 * 1024) })

  assert.equal(response.status, 413)
  assert.equal(response.headers['x-content-type-options'], 'nosniff')
})

test('valid reading is saved and broadcast', async () => {
  const { app, store, socketEvents } = buildTestServer()
  const response = await request(app)
    .post('/api/telemetry')
    .set('x-api-key', 'dev-device-key-placeholder')
    .send(validReading)

  assert.equal(response.status, 201)
  assert.equal(response.body.ok, true)
  assert.equal((await store.latest()).flowRate, 18.5)
  assert.ok(socketEvents.some((event) => event.event === 'telemetry:new'))
})

test('identical reading with unchanged uptime is acknowledged but stored once', async () => {
  const { app, store, clock, backend } = buildTestServer()
  const first = await request(app).post('/api/telemetry').set('x-api-key', 'dev-device-key-placeholder').send(validReading)
  clock.now += 1000
  const duplicate = await request(app).post('/api/telemetry').set('x-api-key', 'dev-device-key-placeholder').send(validReading)
  const status = await request(app).get('/api/system/status')

  assert.equal(first.status, 201)
  assert.equal(duplicate.status, 200)
  assert.equal(duplicate.body.duplicate, true)
  assert.equal(store.readings.length, 1)
  assert.equal(backend.deviceState.lastSeen, clock.now)
  assert.equal(status.body.readingsLastHour, 1)
})

test('uptime moving backwards records and broadcasts a restart', async () => {
  const { app, store, socketEvents, backend } = buildTestServer()
  await request(app).post('/api/telemetry').set('x-api-key', 'dev-device-key-placeholder').send(validReading)
  const restarted = await request(app)
    .post('/api/telemetry')
    .set('x-api-key', 'dev-device-key-placeholder')
    .send({ ...validReading, uptimeSec: 4 })
  const status = await request(app).get('/api/system/status')

  assert.equal(restarted.status, 201)
  assert.equal(store.readings.length, 2)
  assert.equal(backend.deviceState.restartEvents.length, 1)
  assert.equal(status.body.deviceRestarts, 1)
  assert.ok(socketEvents.some((event) => event.event === 'device:restart'))
})

test('enabled calibration converts raw values before storage and validates calculated readings', async () => {
  const config = {
    ...env,
    calibrationEnabled: true,
    pulsesPerLitre: 450,
    pressureVoltageMin: 0.5,
    pressureVoltageMax: 4.5,
    pressureMaxBar: 12,
    pressureAdcMaxVoltage: 3.3,
  }
  const { app, store } = buildTestServer(config)
  const response = await request(app)
    .post('/api/telemetry')
    .set('x-api-key', env.deviceApiKey)
    .send({
      deviceId: 'IETP-G74-ESP32',
      flowSensorOk: true,
      pressureSensorOk: true,
      rawFlowPulses: 30,
      rawFlowIntervalSec: 2,
      rawPressureVoltage: 2.5,
      uptimeSec: 10,
    })

  assert.equal(response.status, 201)
  assert.equal(store.readings[0].flowRate, 2)
  assert.equal(store.readings[0].pressure, 6)
  assert.equal(store.readings[0].rawFlowPulses, 30)
  assert.equal(store.readings[0].rawPressureVoltage, 2.5)
})

test('configured numeric strings are normalized before they are stored', async () => {
  const { app, store } = buildTestServer({ ...env, acceptNumericStrings: true })
  const response = await request(app)
    .post('/api/telemetry')
    .set('x-api-key', env.deviceApiKey)
    .send({ ...validReading, flowRate: '18.5', pressure: '0.42', uptimeSec: '3600' })

  assert.equal(response.status, 201)
  assert.equal(store.readings[0].flowRate, 18.5)
  assert.equal(store.readings[0].pressure, 0.42)
  assert.equal(store.readings[0].uptimeSec, 3600)
})

test('raw log requires admin key, records malformed payloads, and redacts key-shaped fields', async () => {
  const { app } = buildTestServer()
  const invalid = await request(app)
    .post('/api/telemetry')
    .set('x-api-key', 'dev-device-key-placeholder')
    .send({ ...validReading, flowRate: -1, deviceApiKey: 'must-not-leak' })
  const unauthorized = await request(app).get('/api/telemetry/raw-log')
  const authorized = await request(app)
    .get('/api/telemetry/raw-log?limit=20')
    .set('x-admin-key', env.adminKey)

  assert.equal(invalid.status, 400)
  assert.equal(unauthorized.status, 401)
  assert.equal(authorized.status, 200)
  assert.equal(authorized.body.entries.length, 1)
  assert.equal(authorized.body.entries[0].outcome, 'rejected')
  assert.ok(authorized.body.entries[0].errors.some((error) => error.includes('flowRate')))
  assert.equal(authorized.body.entries[0].payload.deviceApiKey, '[REDACTED]')
  assert.doesNotMatch(JSON.stringify(authorized.body), /must-not-leak/)
  const status = await request(app).get('/api/system/status')
  assert.equal(status.body.rejectedReadingsLastHour, 1)
})

test('missing or wrong key returns 401', async () => {
  const { app } = buildTestServer()
  const missing = await request(app).post('/api/telemetry').send(validReading)
  const wrong = await request(app).post('/api/telemetry').set('x-api-key', 'wrong').send(validReading)
  assert.equal(missing.status, 401)
  assert.equal(wrong.status, 401)
})

test('negative flow and pressure 15 return 400', async () => {
  const { app } = buildTestServer()
  const negative = await request(app).post('/api/telemetry').set('x-api-key', 'dev-device-key-placeholder').send({ ...validReading, flowRate: -1 })
  const highPressure = await request(app).post('/api/telemetry').set('x-api-key', 'dev-device-key-placeholder').send({ ...validReading, pressure: 15 })
  assert.equal(negative.status, 400)
  assert.ok(negative.body.errors.some((error) => error.includes('flowRate')))
  assert.equal(highPressure.status, 400)
  assert.ok(highPressure.body.errors.some((error) => error.includes('pressure')))
})

test('false sensor flag with a value returns 400', async () => {
  const { app } = buildTestServer()
  const response = await request(app)
    .post('/api/telemetry')
    .set('x-api-key', 'dev-device-key-placeholder')
    .send({ ...validReading, pressure: null, pressureSensorOk: false, flowRate: 18.5 })

  assert.equal(response.status, 201)

  const invalid = await request(app)
    .post('/api/telemetry')
    .set('x-api-key', 'dev-device-key-placeholder')
    .send({ ...validReading, pressure: 0.42, pressureSensorOk: false })
  assert.equal(invalid.status, 400)
})

test('latest and history return newest and oldest-first data', async () => {
  const { app, store, clock } = buildTestServer()
  await request(app).post('/api/telemetry').set('x-api-key', 'dev-device-key-placeholder').send(validReading)
  clock.now += 1000
  await request(app).post('/api/telemetry').set('x-api-key', 'dev-device-key-placeholder').send({ ...validReading, flowRate: 20 })

  const latest = await request(app).get('/api/telemetry/latest')
  const history = await request(app).get('/api/telemetry/history?limit=1')
  assert.equal(latest.status, 200)
  assert.equal(latest.body.flowRate, 20)
  assert.equal(history.status, 200)
  assert.equal(history.body.length, 1)
  assert.equal(history.body[0].flowRate, 20)
  assert.equal(store.readings.length, 2)
})

test('status flips offline after timeout with an injected clock', async () => {
  const { app, clock, backend } = buildTestServer()
  await request(app).post('/api/telemetry').set('x-api-key', 'dev-device-key-placeholder').send(validReading)

  const initial = await request(app).get('/api/system/status')
  assert.equal(initial.body.deviceOnline, true)

  clock.now += 31 * 1000
  const offline = await request(app).get('/api/system/status')
  assert.equal(offline.body.deviceOnline, false)
  assert.equal(offline.body.secondsSinceLastReading, 31)
  assert.equal(backend.deviceState.lastSeen, 1734500000000)
})
