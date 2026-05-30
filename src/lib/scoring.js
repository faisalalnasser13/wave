/** Band half-widths on the 0–100 axis (points 4→1 from inside out). */
export const SCORING = {
  bands: [
    { points: 4, halfWidth: 2 },
    { points: 3, halfWidth: 5 },
    { points: 2, halfWidth: 10 },
    { points: 1, halfWidth: 15 },
  ],
  oppositeBetPoints: 1,
}

export function bandStyles(targetCenter) {
  return [...SCORING.bands]
    .sort((a, b) => b.halfWidth - a.halfWidth)
    .map(({ points, halfWidth }) => {
      const start = Math.max(0, targetCenter - halfWidth)
      const end = Math.min(100, targetCenter + halfWidth)
      return {
        points,
        right: `${start}%`,
        width: `${end - start}%`,
      }
    })
}

/** Points earned for a guess (0–4). */
export function scoreBand(guess, targetCenter) {
  if (guess == null || targetCenter == null) return 0
  const distance = Math.abs(Number(guess) - Number(targetCenter))
  const ordered = [...SCORING.bands].sort((a, b) => a.halfWidth - b.halfWidth)
  for (const { points, halfWidth } of ordered) {
    if (distance <= halfWidth) return points
  }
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
