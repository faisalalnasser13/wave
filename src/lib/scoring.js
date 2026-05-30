/** Band half-widths on the 0–100 axis (points 1→4 from outside in). */
export const SCORING = {
  bands: [
    { points: 1, halfWidth: 15 },
    { points: 2, halfWidth: 10 },
    { points: 3, halfWidth: 5 },
    { points: 4, halfWidth: 2 },
  ],
}

export function bandStyles(targetCenter) {
  return SCORING.bands.map(({ points, halfWidth }) => {
    const start = Math.max(0, targetCenter - halfWidth)
    const end = Math.min(100, targetCenter + halfWidth)
    return {
      points,
      right: `${start}%`,
      width: `${end - start}%`,
    }
  })
}
