import { constantTimeEqual } from './deviceAuth.js'

export function adminAuth(expectedKey) {
  return (req, res, next) => {
    const suppliedKey = req.header('x-admin-key')
    if (!suppliedKey || !constantTimeEqual(suppliedKey, expectedKey)) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' })
    }
    next()
  }
}
