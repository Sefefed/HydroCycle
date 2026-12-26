function redactPayload(value) {
  if (Array.isArray(value)) return value.map(redactPayload)
  if (!value || typeof value !== 'object') return value

  return Object.fromEntries(Object.entries(value).map(([key, entry]) => {
    if (/api[-_]?key|authorization|secret|token/i.test(key)) return [key, '[REDACTED]']
    return [key, redactPayload(entry)]
  }))
}

export class RawTelemetryLog {
  constructor(limit = 500) {
    this.limit = limit
    this.entries = []
  }

  add({ receivedAt, payload, outcome, errors = [], result = null }) {
    this.entries.push({
      receivedAt,
      payload: redactPayload(payload),
      outcome,
      errors: [...errors],
      result,
    })
    if (this.entries.length > this.limit) {
      this.entries.splice(0, this.entries.length - this.limit)
    }
  }

  latest(limit = 50) {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(Number(limit) || 50)))
    return this.entries.slice(-safeLimit).reverse()
  }
}
