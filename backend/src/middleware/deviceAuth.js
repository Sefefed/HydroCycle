import crypto from 'node:crypto'

export function constantTimeEqual(left, right) {
  const leftDigest = crypto.createHash('sha256').update(String(left ?? '')).digest()
  const rightDigest = crypto.createHash('sha256').update(String(right ?? '')).digest()
  return crypto.timingSafeEqual(leftDigest, rightDigest)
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
