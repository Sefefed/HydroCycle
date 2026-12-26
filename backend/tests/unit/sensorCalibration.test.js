import test from 'node:test'
import assert from 'node:assert/strict'
import { calibrateTelemetry } from '../../src/services/sensorCalibration.js'

const config = {
  calibrationEnabled: true,
  pulsesPerLitre: 450,
  pressureVoltageMin: 0.5,
  pressureVoltageMax: 4.5,
  pressureMaxBar: 12,
}

test('converts pulses counted over the reading interval to litres per minute', () => {
  const result = calibrateTelemetry({
    flowSensorOk: true,
    rawFlowPulses: 30,
    rawFlowIntervalSec: 2,
  }, config)

  assert.deepEqual(result.errors, [])
  assert.equal(result.reading.flowRate, 2)
})

test('converts pressure voltage linearly across configured endpoints', () => {
  const result = calibrateTelemetry({
    pressureSensorOk: true,
    rawPressureVoltage: 2.5,
  }, config)

  assert.deepEqual(result.errors, [])
  assert.equal(result.reading.pressure, 6)
})

test('rejects invalid raw pressure voltage instead of clamping it', () => {
  const result = calibrateTelemetry({
    pressureSensorOk: true,
    rawPressureVoltage: 4.6,
  }, config)

  assert.ok(result.errors.some((error) => error.includes('rawPressureVoltage')))
  assert.equal(result.reading.pressure, undefined)
})

test('leaves processed readings unchanged when calibration is off', () => {
  const reading = { flowRate: 18.5, pressure: 0.42 }
  const result = calibrateTelemetry(reading, { calibrationEnabled: false })

  assert.equal(result.reading, reading)
  assert.deepEqual(result.errors, [])
})
