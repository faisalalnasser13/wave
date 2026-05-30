/**
 * Target zone on the 0–100 spectrum axis.
 * Seven equal segments: green → yellow → orange → red → orange → yellow → green.
 *
 * Tune `totalWidth` to shrink or grow the whole target (all segments scale together).
 */
export const TARGET = {
  totalWidth: 10,
}

/** Segment point values left → right (mirrored around center red). */
const SEGMENT_POINTS = [1, 2, 3, 4, 3, 2, 1]

export const SCORING = {
  oppositeBetPoints: 1,
  targetScore: 10,
}

function segmentWidth() {
  return TARGET.totalWidth / SEGMENT_POINTS.length
}

/** Max distance from target center that still earns `points`. */
function maxDistanceForPoints(points) {
  const sw = segmentWidth()
  const multipliers = { 4: 1, 3: 3, 2: 5, 1: 7 }
  return (multipliers[points] * sw) / 2
}

export function getWinner(scores) {
  const a = scores?.a ?? 0
  const b = scores?.b ?? 0
  if (a >= SCORING.targetScore) return 'a'
  if (b >= SCORING.targetScore) return 'b'
  return null
}

/** Seven equal-width band rectangles for rendering. */
export function bandStyles(targetCenter) {
  if (targetCenter == null) return []

  const sw = segmentWidth()
  const leftEdge = Number(targetCenter) - TARGET.totalWidth / 2

  return SEGMENT_POINTS.map((points, index) => {
    const start = leftEdge + index * sw
    const end = start + sw
    const clampedStart = Math.max(0, start)
    const clampedEnd = Math.min(100, end)
    return {
      index,
      points,
      right: `${clampedStart}%`,
      width: `${clampedEnd - clampedStart}%`,
    }
  }).filter(({ width }) => parseFloat(width) > 0)
}

/** Points earned for a guess (0–4). */
export function scoreBand(guess, targetCenter) {
  if (guess == null || targetCenter == null) return 0
  const distance = Math.abs(Number(guess) - Number(targetCenter))
  if (distance <= maxDistanceForPoints(4)) return 4
  if (distance <= maxDistanceForPoints(3)) return 3
  if (distance <= maxDistanceForPoints(2)) return 2
  if (distance <= maxDistanceForPoints(1)) return 1
  return 0
}

/** Which side of the guess the target lies on (0=left word, 100=right word). */
export function actualTargetDirection(guess, targetCenter) {
  if (targetCenter == null || guess == null) return null
  if (targetCenter < guess) return 'left'
  if (targetCenter > guess) return 'right'
  return 'center'
}

export function isBetCorrect(betDirection, guess, targetCenter) {
  const actual = actualTargetDirection(guess, targetCenter)
  return actual != null && actual !== 'center' && betDirection === actual
}
