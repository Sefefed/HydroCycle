import test from 'node:test'
import assert from 'node:assert/strict'
import { createInvalidPayload, createReading } from './simulator.js'

test('normal reading stays near expected ranges', () => {
  for (let step = 0; step < 100; step += 1) {
    const reading = createReading('normal', step, 3600)
    assert.equal(reading.deviceId, 'IETP-G74-ESP32')
    assert.ok(reading.flowRate >= 16 && reading.flowRate <= 20)
    assert.ok(reading.pressure >= 0.40 && reading.pressure <= 0.50)
    assert.equal(reading.flowSensorOk, true)
    assert.equal(reading.pressureSensorOk, true)
  }
})

test('flow sensor fault uses null and false flag', () => {
  const reading = createReading('flow-sensor-fault', 5, 3600)
  assert.equal(reading.flowSensorOk, false)
  assert.equal(reading.flowRate, null)
  assert.equal(reading.pressureSensorOk, true)
})

test('pressure sensor fault uses null and false flag', () => {
  const reading = createReading('pressure-sensor-fault', 5, 3600)
  assert.equal(reading.pressureSensorOk, false)
  assert.equal(reading.pressure, null)
  assert.equal(reading.flowSensorOk, true)
})

test('low-pressure scenario reaches the configured threshold', () => {
  const reading = createReading('low-pressure', 35, 3600)
  assert.ok(reading.pressure < 0.30)
})

test('invalid payload variants exercise malformed values', () => {
  assert.equal(createInvalidPayload(0).flowRate, -1)
  assert.equal(typeof createInvalidPayload(1).flowRate, 'string')
  assert.equal(createInvalidPayload(2).flowSensorOk, false)
})
