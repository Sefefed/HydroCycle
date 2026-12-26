import dotenv from 'dotenv'

dotenv.config()

function required(name) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

function optionalNumber(name) {
  const value = process.env[name]
  if (value === undefined || value.trim() === '') return null
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) {
    throw new Error(`Environment variable ${name} must be a finite number`)
  }
  return parsed
}

const calibrationEnabled = process.env.CALIBRATION_ENABLED === 'true'
const pulsesPerLitre = optionalNumber('PULSES_PER_LITRE')
const pressureVoltageMin = optionalNumber('PRESSURE_V_MIN')
const pressureVoltageMax = optionalNumber('PRESSURE_V_MAX')
const pressureMaxBar = Number(process.env.PRESSURE_MAX_BAR || 12)
const pressureAdcMaxVoltage = Number(process.env.PRESSURE_ADC_MAX_VOLTAGE || 3.3)

if (!Number.isFinite(pressureAdcMaxVoltage) || pressureAdcMaxVoltage <= 0 || pressureAdcMaxVoltage > 3.3) {
  throw new Error('PRESSURE_ADC_MAX_VOLTAGE must be greater than 0 and no more than 3.3 V')
}

if (calibrationEnabled) {
  if (!pulsesPerLitre || pulsesPerLitre <= 0) {
    throw new Error('CALIBRATION_ENABLED requires a positive PULSES_PER_LITRE')
  }
  if (
    pressureVoltageMin === null
    || pressureVoltageMax === null
    || pressureVoltageMin < 0
    || pressureVoltageMax > pressureAdcMaxVoltage
    || pressureVoltageMax <= pressureVoltageMin
  ) {
    throw new Error('CALIBRATION_ENABLED requires pressure voltage endpoints within the ADC range, with max greater than min')
  }
  if (!Number.isFinite(pressureMaxBar) || pressureMaxBar <= 0 || pressureMaxBar > 12) {
    throw new Error('PRESSURE_MAX_BAR must be greater than 0 and no more than 12')
  }
}

export const env = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI || '',
  deviceApiKey: required('DEVICE_API_KEY'),
  adminKey: required('ADMIN_KEY'),
  deviceIds: (process.env.DEVICE_ID || 'IETP-G74-ESP32')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  lowPressureBar: Number(process.env.LOW_PRESSURE_BAR || 0.30),
  offlineSeconds: Number(process.env.DEVICE_OFFLINE_SECONDS || 30),
  maxFlowLpm: Number(process.env.MAX_FLOW_LPM || 100),
  acceptNumericStrings: process.env.ACCEPT_NUMERIC_STRINGS === 'true',
  calibrationEnabled,
  pulsesPerLitre,
  pressureVoltageMin,
  pressureVoltageMax,
  pressureMaxBar,
  pressureAdcMaxVoltage,
}
