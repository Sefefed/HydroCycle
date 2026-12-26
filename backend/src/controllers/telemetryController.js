import { calibrateTelemetry } from '../services/sensorCalibration.js'
import { normalizeTelemetry, validateTelemetry } from '../utils/validateTelemetry.js'

const DUPLICATE_FIELDS = [
  'deviceId',
  'flowRate',
  'pressure',
  'flowSensorOk',
  'pressureSensorOk',
  'uptimeSec',
  'wifiRssi',
  'rawFlowPulses',
  'rawFlowIntervalSec',
  'rawPressureVoltage',
]

function pruneOlderThan(items, cutoff) {
  while (items.length && items[0] < cutoff) items.shift()
}

export function createTelemetryController({
  env,
  store,
  io,
  deviceState = {},
  rawLog,
  now = () => Date.now(),
}) {
  Object.assign(deviceState, {
    lastSeen: null,
    lastUptimeSec: null,
    lastReading: null,
    deviceRestarts: 0,
    restartEvents: [],
    readingTimes: [],
    rejectedReadingTimes: [],
  }, deviceState)

  function getStatus(overrides = null) {
    const lastSeen = deviceState.lastSeen
    const currentTime = now()
    const secondsSince = lastSeen !== null ? Math.max(0, Math.floor((currentTime - lastSeen) / 1000)) : null
    pruneOlderThan(deviceState.readingTimes, currentTime - 60 * 60 * 1000)
    pruneOlderThan(deviceState.rejectedReadingTimes, currentTime - 60 * 60 * 1000)
    return {
      deviceOnline: lastSeen !== null ? secondsSince <= env.offlineSeconds : false,
      lastSeenAt: lastSeen !== null ? new Date(lastSeen).toISOString() : null,
      secondsSinceLastReading: secondsSince,
      thresholds: { lowPressureBar: env.lowPressureBar },
      readingsLastHour: deviceState.readingTimes.length,
      rejectedReadingsLastHour: deviceState.rejectedReadingTimes.length,
      deviceRestarts: deviceState.deviceRestarts,
      ...overrides,
    }
  }

  return {
    getStatus,
    async post(req, res) {
      const currentTime = now()
      const normalized = normalizeTelemetry(req.body, env)
      const calibration = calibrateTelemetry(normalized, env)
      const errors = [
        ...calibration.errors,
        ...validateTelemetry(calibration.reading, env),
      ]

      if (errors.length) {
        rawLog?.add({
          receivedAt: new Date(currentTime).toISOString(),
          payload: req.body,
          outcome: 'rejected',
          errors,
        })
        deviceState.rejectedReadingTimes.push(currentTime)
        return res.status(400).json({ ok: false, errors })
      }

      const receivedAt = new Date(currentTime).toISOString()
      const input = calibration.reading
      const reading = {
        deviceId: input.deviceId,
        flowRate: input.flowRate,
        pressure: input.pressure,
        flowSensorOk: input.flowSensorOk,
        pressureSensorOk: input.pressureSensorOk,
        uptimeSec: input.uptimeSec,
        wifiRssi: input.wifiRssi,
        rawFlowPulses: input.rawFlowPulses,
        rawFlowIntervalSec: input.rawFlowIntervalSec,
        rawPressureVoltage: input.rawPressureVoltage,
        deviceTime: input.deviceTime,
        receivedAt,
      }

      const previousUptime = deviceState.lastUptimeSec
      const restarted = Number.isFinite(reading.uptimeSec)
        && Number.isFinite(previousUptime)
        && reading.uptimeSec < previousUptime
      const duplicate = !restarted
        && Number.isFinite(reading.uptimeSec)
        && reading.uptimeSec === previousUptime
        && deviceState.lastReading
        && DUPLICATE_FIELDS.every((field) => reading[field] === deviceState.lastReading[field])

      if (duplicate) {
        deviceState.lastSeen = currentTime
        rawLog?.add({
          receivedAt,
          payload: req.body,
          outcome: 'duplicate',
          result: 'Identical reading with unchanged uptime; not stored.',
        })
        io.emit('status:update', getStatus())
        return res.status(200).json({ ok: true, duplicate: true })
      }

      await store.save(reading)

      if (restarted) {
        const event = {
          deviceId: reading.deviceId,
          receivedAt,
          previousUptimeSec: previousUptime,
          uptimeSec: reading.uptimeSec,
        }
        deviceState.deviceRestarts += 1
        deviceState.restartEvents.push(event)
        if (deviceState.restartEvents.length > 100) deviceState.restartEvents.shift()
        io.emit('device:restart', event)
      }

      deviceState.lastSeen = currentTime
      deviceState.lastReading = reading
      if (Number.isFinite(reading.uptimeSec)) deviceState.lastUptimeSec = reading.uptimeSec
      deviceState.readingTimes.push(currentTime)
      pruneOlderThan(deviceState.readingTimes, currentTime - 60 * 60 * 1000)
      rawLog?.add({ receivedAt, payload: req.body, outcome: 'accepted' })
      io.emit('telemetry:new', reading)
      io.emit('status:update', getStatus())
      return res.status(201).json({ ok: true })
    },
    async latest(_req, res) {
      const reading = await store.latest()
      if (!reading) return res.status(404).json({ ok: false, error: 'No readings received yet' })
      return res.json(reading)
    },
    async history(req, res) {
      const rawLimit = Number(req.query.limit)
      const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(2000, rawLimit)) : 200
      const from = req.query.from ? Date.parse(req.query.from) : null
      const to = req.query.to ? Date.parse(req.query.to) : null
      if ((req.query.from && !Number.isFinite(from)) || (req.query.to && !Number.isFinite(to))) {
        return res.status(400).json({ ok: false, errors: ['from and to must be valid ISO timestamps'] })
      }
      const readings = await store.history({ from, to, limit })
      return res.json(readings)
    },
    async status(_req, res) {
      return res.json(getStatus())
    },
    async rawLog(req, res) {
      return res.json({ entries: rawLog?.latest(req.query.limit) || [] })
    },
  }
}
