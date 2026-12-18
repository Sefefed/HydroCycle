export function deriveSystemStatus(reading, status, thresholds = {}) {
  const lowPressureBar = thresholds.lowPressureBar ?? status?.thresholds?.lowPressureBar ?? 0.30

  if (!reading) {
    return {
      state: 'NO_DATA',
      title: 'Waiting for data',
      detail: 'No reading received yet.',
      tone: 'offline',
    }
  }
  if (status?.deviceOnline === false) {
    const seconds = status.secondsSinceLastReading
    const lastTime = status.lastSeenAt
      ? new Date(status.lastSeenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : 'unknown'
    return {
      state: 'OFFLINE',
      title: 'Device offline',
      detail: `No data for ${seconds ?? '—'} s. Last reading ${lastTime}.`,
      tone: 'offline',
    }
  }
  if (reading.flowSensorOk === false || reading.pressureSensorOk === false) {
    const names = [
      reading.flowSensorOk === false ? 'Flow sensor' : null,
      reading.pressureSensorOk === false ? 'Pressure sensor' : null,
    ].filter(Boolean)
    const subject = names.join(' and ')
    return {
      state: 'SENSOR_FAULT',
      title: 'Sensor fault',
      detail: `${subject} not responding. Check the cable.`,
      tone: 'fault',
    }
  }
  if (typeof reading.pressure === 'number' && reading.pressure < lowPressureBar) {
    return {
      state: 'LOW_PRESSURE',
      title: 'Low pressure',
      detail: `Chamber pressure ${reading.pressure.toFixed(2)} bar is below ${lowPressureBar.toFixed(2)} bar. Inspect the pump chamber and connections.`,
      tone: 'low',
    }
  }
  return {
    state: 'NORMAL',
    title: 'Normal',
    detail: 'Readings are within the expected range.',
    tone: 'normal',
  }
}
