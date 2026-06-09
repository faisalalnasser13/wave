export const DEFAULT_TIMERS = {
  clueSec: 60,
  guessSec: 60,
}

/** Grace period after a phase starts before the countdown begins (network + UI sync). */
export const PHASE_START_BUFFER_MS = 2000

/** guessSec covers both guessing and betting phases. */
export function normalizeTimers(raw) {
  const source = raw ?? {}
  return {
    clueSec: clampTimer(source.clueSec, DEFAULT_TIMERS.clueSec),
    guessSec: clampTimer(
      source.guessSec ?? source.betSec ?? DEFAULT_TIMERS.guessSec,
      DEFAULT_TIMERS.guessSec,
    ),
  }
}

function clampTimer(value, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(300, Math.max(10, Math.round(n)))
}

/**
 * Timestamps for a timed phase: short buffer, then the configured duration.
 * Host timeouts use phaseEndsAt; UI holds the full duration during the buffer.
 */
export function phaseTimerFields(durationSec) {
  if (durationSec == null) {
    return { phaseReadyAt: null, phaseEndsAt: null }
  }
  const readyAt = Date.now() + PHASE_START_BUFFER_MS
  return {
    phaseReadyAt: readyAt,
    phaseEndsAt: readyAt + durationSec * 1000,
  }
}

/** @deprecated use phaseTimerFields */
export function phaseEndTimestamp(secondsFromNow) {
  return phaseTimerFields(secondsFromNow).phaseEndsAt
}
