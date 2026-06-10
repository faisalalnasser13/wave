/** When 2+ guessers are eligible, confirmations are averaged instead of first-click wins. */
export function usesAverageGuessing(eligibleCount) {
  return eligibleCount >= 2
}

/** Mean of dial positions 0–100, rounded to nearest integer. */
export function averageDialValues(values) {
  const nums = values
    .filter((v) => v != null && Number.isFinite(Number(v)))
    .map((v) => Math.max(0, Math.min(100, Math.round(Number(v)))))
  if (nums.length === 0) return { value: 50, count: 0 }
  const sum = nums.reduce((a, b) => a + b, 0)
  return { value: Math.round(sum / nums.length), count: nums.length }
}

export function submissionValues(submissions) {
  if (!submissions || typeof submissions !== 'object') return []
  return Object.values(submissions).filter((v) => v != null)
}

/** Live average marker — only when 2+ submissions exist. */
export function liveAverageMarker(submissions) {
  const { value, count } = averageDialValues(submissionValues(submissions))
  if (count < 2) return null
  return { value }
}

export const AVERAGE_MARKER_COLOR = {
  pin: 'bg-neutral-900',
  border: 'border-neutral-900',
  text: 'text-neutral-800',
}
