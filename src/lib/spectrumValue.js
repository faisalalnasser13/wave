/** Dial positions use half-steps on the 0–100 spectrum (0, 0.5, 1, … 100). */
export const SPECTRUM_STEP = 0.5

export function clampSpectrumValue(value, fallback = 50) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  const clamped = Math.max(0, Math.min(100, n))
  return Math.round(clamped / SPECTRUM_STEP) * SPECTRUM_STEP
}

export function dialValue(round, uid) {
  const dial = round.dials?.[uid]
  if (typeof dial === 'number') return dial
  return dial && dial.roundId === round.id ? dial.value : 50
}
