import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { adminAuth } from '../middleware/adminAuth.js'
import { deviceAuth } from '../middleware/deviceAuth.js'

export function createTelemetryRoutes({ env, controller, rawLog }) {
  const router = Router()
  const telemetryLimit = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  })

  router.post('/telemetry', telemetryLimit, deviceAuth(env.deviceApiKey), controller.post)
  router.get('/telemetry/raw-log', adminAuth(env.adminKey), controller.rawLog)
  router.get('/telemetry/latest', controller.latest)
  router.get('/telemetry/history', controller.history)
  router.get('/system/status', controller.status)
  return router
}