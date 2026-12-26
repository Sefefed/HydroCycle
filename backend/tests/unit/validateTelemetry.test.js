import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeTelemetry, validateTelemetry } from '../../src/utils/validateTelemetry.js'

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

test('numeric string normalization does not mutate input and makes numbers usable downstream', () => {
  const body = { flowRate: '18.5', pressure: '0.42', uptimeSec: '3600' }
  const normalized = normalizeTelemetry(body, { acceptNumericStrings: true })

  assert.deepEqual(normalized, { flowRate: 18.5, pressure: 0.42, uptimeSec: 3600 })
  assert.deepEqual(body, { flowRate: '18.5', pressure: '0.42', uptimeSec: '3600' })
})

test('raw flow values require a valid pulse interval and raw pressure stays within ADC range', () => {
  const body = {
    deviceId: 'IETP-G74-ESP32',
    flowRate: 18.5,
    pressure: 0.42,
    flowSensorOk: true,
    pressureSensorOk: true,
    rawFlowPulses: 10,
    rawFlowIntervalSec: 0,
    rawPressureVoltage: 3.4,
  }
  const errors = validateTelemetry(body, { ...options, pressureAdcMaxVoltage: 3.3 })

  assert.ok(errors.some((error) => error.includes('rawFlowIntervalSec')))
  assert.ok(errors.some((error) => error.includes('rawPressureVoltage')))
})
