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
    errors.push('deviceId is missing or not an accepted device ID')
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

  if (body.uptimeSec !== undefined && (typeof body.uptimeSec !== 'number' || !Number.isFinite(body.uptimeSec) || body.uptimeSec < 0)) {
    errors.push('uptimeSec must be a non-negative finite number')
  }
  if (body.wifiRssi !== undefined && (typeof body.wifiRssi !== 'number' || !Number.isFinite(body.wifiRssi))) {
    errors.push('wifiRssi must be a finite number')
  }
  if (body.deviceTime !== undefined && body.deviceTime !== null) {
    const timestamp = typeof body.deviceTime === 'string' ? Date.parse(body.deviceTime) : NaN
    if (!Number.isFinite(timestamp)) {
      // deviceTime is optional and never trusted, so invalid values are ignored.
      delete body.deviceTime
    }
  }

  return errors
}
