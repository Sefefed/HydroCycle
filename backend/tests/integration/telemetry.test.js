import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../../src/server.js'
import { MemoryTelemetryStore } from '../../src/services/telemetryStore.js'

function buildTestServer() {
  const store = new MemoryTelemetryStore()
  const clock = { now: 1734500000000 }
  const socketEvents = []
  const io = { emit(event, payload) { socketEvents.push({ event, payload }) } }
  const backend = createApp({
    store,
    io,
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
