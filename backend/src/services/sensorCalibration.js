export function calibrateTelemetry(body, config) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || !config.calibrationEnabled) {
    return { reading: body, errors: [] }
  }

  const reading = { ...body }
  const errors = []

  if (reading.flowSensorOk !== false && reading.rawFlowPulses !== undefined && reading.rawFlowPulses !== null) {
    if (!Number.isFinite(config.pulsesPerLitre) || config.pulsesPerLitre <= 0) {
      errors.push('PULSES_PER_LITRE must be configured as a positive number')
    } else if (!Number.isFinite(reading.rawFlowPulses) || reading.rawFlowPulses < 0) {
      errors.push('rawFlowPulses must be a non-negative finite number')
    } else if (!Number.isFinite(reading.rawFlowIntervalSec) || reading.rawFlowIntervalSec <= 0) {
      errors.push('rawFlowIntervalSec must be a positive finite number when rawFlowPulses is provided')
    } else {
      reading.flowRate = (reading.rawFlowPulses / config.pulsesPerLitre) * (60 / reading.rawFlowIntervalSec)
    }
  }

  if (reading.pressureSensorOk !== false && reading.rawPressureVoltage !== undefined && reading.rawPressureVoltage !== null) {
    if (
      !Number.isFinite(config.pressureVoltageMin)
      || !Number.isFinite(config.pressureVoltageMax)
      || config.pressureVoltageMax <= config.pressureVoltageMin
    ) {
      errors.push('PRESSURE_V_MIN and PRESSURE_V_MAX must define a valid calibration range')
    } else if (
      !Number.isFinite(reading.rawPressureVoltage)
      || reading.rawPressureVoltage < config.pressureVoltageMin
      || reading.rawPressureVoltage > config.pressureVoltageMax
    ) {
      errors.push('rawPressureVoltage must be within the configured pressure calibration range')
    } else {
      reading.pressure = (
        (reading.rawPressureVoltage - config.pressureVoltageMin)
        / (config.pressureVoltageMax - config.pressureVoltageMin)
      ) * config.pressureMaxBar
    }
  }

  return { reading, errors }
}
