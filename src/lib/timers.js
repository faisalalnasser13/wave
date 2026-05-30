export const DEFAULT_TIMERS = {
  clueSec: 45,
  guessSec: 60,
  betSec: 30,
}

export function normalizeTimers(raw) {
  const source = raw ?? DEFAULT_TIMERS
  return {
    clueSec: clampTimer(source.clueSec, DEFAULT_TIMERS.clueSec),
    guessSec: clampTimer(source.guessSec, DEFAULT_TIMERS.guessSec),
    betSec: clampTimer(source.betSec, DEFAULT_TIMERS.betSec),
  }
}

function clampTimer(value, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(300, Math.max(10, Math.round(n)))
}

export function phaseEndTimestamp(secondsFromNow) {
  if (secondsFromNow == null) return null
  return Date.now() + secondsFromNow * 1000
}
