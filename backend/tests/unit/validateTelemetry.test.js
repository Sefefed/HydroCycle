import test from 'node:test'
import assert from 'node:assert/strict'
import { validateTelemetry } from '../../src/utils/validateTelemetry.js'

const options = {
  deviceIds: ['IETP-G74-ESP32'],
  maxFlowLpm: 100,
  acceptNumericStrings: false,
}

test('valid reading has no errors', () => {
  const body = {
    deviceId: 'IETP-G74-ESP32',
    flowRate: 18.5,
    pressure: 0.42,
    flowSensorOk: true,
    pressureSensorOk: true,
  }
  assert.deepEqual(validateTelemetry(body, options), [])
})

test('negative flow names flowRate', () => {
  const body = { deviceId: 'IETP-G74-ESP32', flowRate: -1, pressure: 0.42, flowSensorOk: true, pressureSensorOk: true }
  assert.ok(validateTelemetry(body, options).some((error) => error.startsWith('flowRate')))
})

test('pressure above range names pressure', () => {
  const body = { deviceId: 'IETP-G74-ESP32', flowRate: 18.5, pressure: 15, flowSensorOk: true, pressureSensorOk: true }
  assert.ok(validateTelemetry(body, options).some((error) => error.startsWith('pressure')))
})

test('false sensor flag requires null value', () => {
  const body = { deviceId: 'IETP-G74-ESP32', flowRate: 18.5, pressure: 0.42, flowSensorOk: true, pressureSensorOk: false }
  assert.ok(validateTelemetry(body, options).some((error) => error.includes('pressure must be null')))
})

test('numeric strings are configurable', () => {
  const body = { deviceId: 'IETP-G74-ESP32', flowRate: '18.5', pressure: '0.42', flowSensorOk: true, pressureSensorOk: true }
  assert.equal(validateTelemetry(body, options).length, 2)
  assert.deepEqual(validateTelemetry(body, { ...options, acceptNumericStrings: true }), [])
})
