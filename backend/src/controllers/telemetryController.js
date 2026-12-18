import { validateTelemetry } from '../utils/validateTelemetry.js'

export function createTelemetryController({ env, store, io, deviceState, now = () => Date.now() }) {
  function getStatus(overrides = null) {
    if (overrides) return overrides
    const lastSeen = deviceState.lastSeen
    const secondsSince = lastSeen ? Math.max(0, Math.floor((now() - lastSeen) / 1000)) : null
    return {
      deviceOnline: lastSeen ? secondsSince <= env.offlineSeconds : false,
      lastSeenAt: lastSeen ? new Date(lastSeen).toISOString() : null,
      secondsSinceLastReading: secondsSince,
      thresholds: { lowPressureBar: env.lowPressureBar },
    }
  }

  return {
    getStatus,
    async post(req, res) {
      const errors = validateTelemetry(req.body, env)
      if (errors.length) {
        return res.status(400).json({ ok: false, errors })
      }

      const receivedAt = new Date(now()).toISOString()
      const reading = {
        deviceId: req.body.deviceId,
        flowRate: req.body.flowRate,
        pressure: req.body.pressure,
        flowSensorOk: req.body.flowSensorOk,
        pressureSensorOk: req.body.pressureSensorOk,
        uptimeSec: req.body.uptimeSec,
        wifiRssi: req.body.wifiRssi,
        deviceTime: req.body.deviceTime,
        receivedAt,
      }

      await store.save(reading)
      deviceState.lastSeen = now()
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
  }
}
