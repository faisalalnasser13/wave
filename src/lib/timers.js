export const DEFAULT_TIMERS = {
  clueSec: 60,
  guessSec: 60,
}

/** Grace period after a phase starts before the countdown begins (network + UI sync). */
export const PHASE_START_BUFFER_MS = 2000
export const ROUND_END_BUFFER_MS = 1000

export function skipDeadline(round) {
  if (round.phase !== 'clue' || round.phaseReadyAt == null || round.phaseEndsAt == null) return null
  return Math.min(round.phaseReadyAt + 10000, round.phaseEndsAt)
}

export function phaseRemainingMs(endsAt, readyAt, now = Date.now()) {
  if (endsAt == null) return 0
  return Math.max(0, endsAt - Math.max(now, readyAt ?? now))
}

// Derive the pulse from the countdown so it stays in sync after a suspended tab resumes.
export function countdownWarning(phase, remainingMs, started) {
  if (!started || (phase !== 'clue' && phase !== 'guessing') ||
      remainingMs <= 0 || remainingMs > 11000) return null

  const elapsed = (11000 - remainingMs) / 1000
  // Ramp from 0.5 to 2 pulses per second, then hold that rate for the final five.
  const ramp = Math.min(6, elapsed)
  const cycles = 0.5 * ramp + ramp ** 2 / 8 + 2 * (elapsed - ramp)
  const wave = Math.sin(Math.PI * cycles) ** 2
  const intensity = 0.14 + 0.86 * (ramp / 6) ** 2
  return {
    screen: intensity * (0.12 + 0.88 * wave),
    clockSolid: wave >= 0.7 - 0.3 * intensity,
  }
}

export function normalizeTimers(raw) {
  const source = raw ?? {}
  return {
    clueSec: clampTimer(source.clueSec, DEFAULT_TIMERS.clueSec),
    guessSec: clampTimer(
      source.guessSec,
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
