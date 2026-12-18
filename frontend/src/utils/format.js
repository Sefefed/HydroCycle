export function formatNumber(value, decimals = 1) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  return value.toFixed(decimals)
}

export function formatLocalTime(value, includeSeconds = false, timezone) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat([], {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    ...(includeSeconds ? { second: '2-digit' } : {}),
  }).format(date)
}

export function formatSecondsAgo(value, now = Date.now()) {
  if (!value) return '—'
  const seconds = Math.max(0, Math.floor((now - new Date(value).getTime()) / 1000))
  if (seconds < 60) return `${seconds} s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`
  return `${Math.floor(seconds / 3600)} h ago`
}

export function formatUptime(seconds) {
  if (typeof seconds !== 'number') return '—'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${hours} h ${String(minutes).padStart(2, '0')} min`
}

export function rssiLabel(rssi) {
  if (typeof rssi !== 'number') return 'Unknown'
  if (rssi >= -55) return 'Excellent'
  if (rssi >= -67) return 'Good'
  if (rssi >= -75) return 'Fair'
  return 'Weak'
}
