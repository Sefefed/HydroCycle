const NUMERIC_FIELDS = [
  'flowRate',
  'pressure',
  'uptimeSec',
  'wifiRssi',
  'rawFlowPulses',
  'rawFlowIntervalSec',
  'rawPressureVoltage',
]

export function normalizeTelemetry(body, options = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return body

  const normalized = { ...body }
  if (options.acceptNumericStrings) {
    NUMERIC_FIELDS.forEach((field) => {
      if (typeof normalized[field] === 'string' && normalized[field].trim() !== '') {
        normalized[field] = Number(normalized[field])
      }
    })
  }

  if (normalized.deviceTime !== undefined && normalized.deviceTime !== null) {
    const timestamp = typeof normalized.deviceTime === 'string' ? Date.parse(normalized.deviceTime) : NaN
    if (!Number.isFinite(timestamp)) delete normalized.deviceTime
  }
  return normalized
}

export function validateTelemetry(body, options) {
  const {
    deviceIds,
    maxFlowLpm,
    acceptNumericStrings = false,
  } = options
  const errors = []

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return ['body must be a JSON object']
  }

  if (typeof body.deviceId !== 'string' || !deviceIds.includes(body.deviceId)) {
    errors.push('deviceId is missing or is not an accepted device ID')
  }

  function validateNumber(field, value, minimum, maximum, allowNull) {
    if (allowNull && value === null) return
    let candidate = value
    if (acceptNumericStrings && typeof candidate === 'string' && candidate.trim() !== '') {
      candidate = Number(candidate)
    }
    if (typeof candidate !== 'number' || !Number.isFinite(candidate) || candidate < minimum || candidate > maximum) {
      errors.push(`${field} must be a finite number between ${minimum} and ${maximum}${allowNull ? ' or null' : ''}`)
    }
  }

  validateNumber('flowRate', body.flowRate, 0, maxFlowLpm, true)
  validateNumber('pressure', body.pressure, 0, 12, true)

  if (typeof body.flowSensorOk !== 'boolean') {
    errors.push('flowSensorOk must be a boolean')
  }
  if (typeof body.pressureSensorOk !== 'boolean') {
    errors.push('pressureSensorOk must be a boolean')
  }

  if (body.flowSensorOk === false && body.flowRate !== null) {
    errors.push('flowRate must be null when flowSensorOk is false')
  }
  if (body.pressureSensorOk === false && body.pressure !== null) {
    errors.push('pressure must be null when pressureSensorOk is false')
  }
  if (body.rawFlowPulses !== undefined && body.rawFlowPulses !== null) {
    if (!Number.isFinite(body.rawFlowPulses) || body.rawFlowPulses < 0 || !Number.isInteger(body.rawFlowPulses)) {
      errors.push('rawFlowPulses must be a non-negative whole number')
    }
    if (!Number.isFinite(body.rawFlowIntervalSec) || body.rawFlowIntervalSec <= 0) {
      errors.push('rawFlowIntervalSec must be a positive finite number when rawFlowPulses is provided')
    }
  }
  if (body.rawFlowIntervalSec !== undefined && body.rawFlowIntervalSec !== null
    && (!Number.isFinite(body.rawFlowIntervalSec) || body.rawFlowIntervalSec <= 0)) {
    errors.push('rawFlowIntervalSec must be a positive finite number')
  }
  if (body.flowSensorOk === false && body.rawFlowPulses != null) {
    errors.push('rawFlowPulses must be null or omitted when flowSensorOk is false')
  }
  if (body.rawPressureVoltage !== undefined && body.rawPressureVoltage !== null) {
    const maxVoltage = options.pressureAdcMaxVoltage ?? 3.3
    if (!Number.isFinite(body.rawPressureVoltage) || body.rawPressureVoltage < 0 || body.rawPressureVoltage > maxVoltage) {
      errors.push(`rawPressureVoltage must be between 0 and ${maxVoltage} V`)
    }
  }
  if (body.pressureSensorOk === false && body.rawPressureVoltage != null) {
    errors.push('rawPressureVoltage must be null or omitted when pressureSensorOk is false')
  }

  if (body.uptimeSec !== undefined && (typeof body.uptimeSec !== 'number' || !Number.isFinite(body.uptimeSec) || body.uptimeSec < 0)) {
    errors.push('uptimeSec must be a non-negative finite number')
  }
  if (body.wifiRssi !== undefined && (typeof body.wifiRssi !== 'number' || !Number.isFinite(body.wifiRssi))) {
    errors.push('wifiRssi must be a finite number')
  }
  return errors
}
