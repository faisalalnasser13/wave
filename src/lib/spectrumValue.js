/** Dial positions use half-steps on the 0–100 spectrum (0, 0.5, 1, … 100). */
export const SPECTRUM_STEP = 0.5

export function clampSpectrumValue(value, fallback = 50) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  const clamped = Math.max(0, Math.min(100, n))
  return Math.round(clamped / SPECTRUM_STEP) * SPECTRUM_STEP
}
