import mongoose from 'mongoose'
import { Telemetry } from '../models/Telemetry.js'

export class MemoryTelemetryStore {
  constructor(limit = 5000) {
    this.limit = limit
    this.readings = []
  }

  async save(reading) {
    this.readings.push(reading)
    if (this.readings.length > this.limit) {
      this.readings.splice(0, this.readings.length - this.limit)
    }
    return reading
  }

  async latest() {
    return this.readings.at(-1) || null
  }

  async history({ from, to, limit = 200 }) {
    const safeLimit = Math.max(1, Math.min(2000, limit))
    return this.readings
      .filter((reading) => {
        const time = Date.parse(reading.receivedAt)
        return (!from || time >= from) && (!to || time <= to)
      })
      .slice(-safeLimit)
  }

  reset() {
    this.readings = []
  }
}

export class MongoTelemetryStore {
  async save(reading) {
    const saved = await Telemetry.create(reading)
    return saved.toObject()
  }

  async latest() {
    return Telemetry.findOne().sort({ receivedAt: -1 }).lean().exec()
  }

  async history({ from, to, limit = 200 }) {
    const safeLimit = Math.max(1, Math.min(2000, limit))
    const query = {}
    if (from || to) {
      query.receivedAt = {}
      if (from) query.receivedAt.$gte = new Date(from)
      if (to) query.receivedAt.$lte = new Date(to)
    }
    return Telemetry.find(query).sort({ receivedAt: 1 }).limit(safeLimit).lean().exec()
  }
}

export async function createTelemetryStore(mongoUri) {
  if (!mongoUri) {
    console.log('[telemetry] Using in-memory ring buffer (5000 readings)')
    return new MemoryTelemetryStore(5000)
  }
  await mongoose.connect(mongoUri)
  console.log('[telemetry] Using MongoDB store')
  return new MongoTelemetryStore()
}
