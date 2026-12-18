import dotenv from 'dotenv'

dotenv.config()

function required(name) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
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
}
