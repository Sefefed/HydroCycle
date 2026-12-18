import crypto from 'node:crypto'

export function constantTimeEqual(left, right) {
  const leftBuffer = Buffer.from(String(left))
  const rightBuffer = Buffer.from(String(right))
  if (leftBuffer.length !== rightBuffer.length) return false
  return crypto.timingSafeEqual(leftBuffer, rightBuffer)
}

export function deviceAuth(expectedKey) {
  return (req, res, next) => {
    const suppliedKey = req.header('x-api-key')
    if (!suppliedKey || !constantTimeEqual(suppliedKey, expectedKey)) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' })
    }
    next()
  }
}
