import mongoose from 'mongoose'

const telemetrySchema = new mongoose.Schema({
  deviceId: { type: String, required: true, index: true },
  flowRate: { type: Number, default: null },
  pressure: { type: Number, default: null },
  flowSensorOk: { type: Boolean, required: true },
  pressureSensorOk: { type: Boolean, required: true },
  uptimeSec: Number,
  wifiRssi: Number,
  rawFlowPulses: Number,
  rawFlowIntervalSec: Number,
  rawPressureVoltage: Number,
  deviceTime: Date,
  receivedAt: { type: Date, required: true, index: true },
}, { versionKey: false })

// TODO-CONFIRM: retention duration may need to be extended for project evidence.
telemetrySchema.index({ receivedAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 })

export const Telemetry = mongoose.models.Telemetry || mongoose.model('Telemetry', telemetrySchema)
