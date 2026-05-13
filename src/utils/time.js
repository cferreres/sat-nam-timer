export function formatTime(seconds) {
  const s = Math.max(0, Math.round(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  }
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export function totalSeconds(intervals) {
  return intervals.reduce((sum, iv) => sum + (iv.duration || 0), 0)
}

export function scaledSeconds(seconds, scale) {
  return Math.round((seconds * scale) / 100)
}
