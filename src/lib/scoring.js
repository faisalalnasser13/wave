/**
 * Target zone on the 0–100 spectrum axis.
 * Seven equal segments: green → yellow → orange → red → orange → yellow → green.
 *
 * Tune `totalWidth` to shrink or grow the whole target (all segments scale together).
 */
export const TARGET = {
  totalWidth: 20,
}

/** Segment point values left → right (mirrored around center red). */
export const TARGET_SEGMENT_POINTS = [1, 2, 3, 4, 3, 2, 1]

export const SCORING = {
  oppositeBetPoints: 1,
}

export const DEFAULT_TARGET_SCORE = 10

export function normalizeTargetScore(n) {
  const v = Number(n)
  if (Number.isNaN(v)) return DEFAULT_TARGET_SCORE
  return Math.min(50, Math.max(3, Math.round(v)))
}

export function getWinner(scores, targetScore = DEFAULT_TARGET_SCORE) {
  const goal = normalizeTargetScore(targetScore)
  const a = scores?.a ?? 0
  const b = scores?.b ?? 0
  if (a >= goal && b < goal) return 'a'
  if (b >= goal && a < goal) return 'b'
  return null
}

/** Both teams cross the win threshold on the same scoring event. */
export function bothCrossedTargetSimultaneously(scoresBefore, scoresAfter, targetScore) {
  const goal = normalizeTargetScore(targetScore)
  const beforeA = scoresBefore?.a ?? 0
  const beforeB = scoresBefore?.b ?? 0
  const afterA = scoresAfter?.a ?? 0
  const afterB = scoresAfter?.b ?? 0
  return (
    beforeA < goal &&
    afterA >= goal &&
    beforeB < goal &&
    afterB >= goal
  )
}

function segmentWidth() {
  return TARGET.totalWidth / TARGET_SEGMENT_POINTS.length
}

/** Max distance from target center that still earns `points`. */
function maxDistanceForPoints(points) {
  const sw = segmentWidth()
  const multipliers = { 4: 1, 3: 3, 2: 5, 1: 7 }
  return (multipliers[points] * sw) / 2
}

/** Seven equal-width band rectangles for rendering. */
export function bandStyles(targetCenter) {
  if (targetCenter == null) return []

  const sw = segmentWidth()
  const leftEdge = Number(targetCenter) - TARGET.totalWidth / 2

  return TARGET_SEGMENT_POINTS.map((points, index) => {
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

