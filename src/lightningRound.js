/** roundSeq values that become duel rounds — keep disjoint from CATEGORY_ROUND_NUMBERS */
export const LIGHTNING_ROUND_NUMBERS = [2]

/** Player-facing name for lightning / duel rounds */
export const DUEL_ROUND_LABEL = 'مبارزة'

/** Shown below the spectrum during duel clue/guess phases */
export const DUEL_SCORING_HINT = 'الفريق الأقرب يحصل على نقطتين'

export const LIGHTNING_POINTS = 2

export function isLightningRoundNumber(roundSeq) {
  return LIGHTNING_ROUND_NUMBERS.includes(Number(roundSeq))
}

export function isLightningRound(round) {
  return round?.roundType === 'lightning'
}

export function lightningDurationSec(sec) {
  const n = Number(sec)
  if (!Number.isFinite(n)) return 10
  return Math.max(10, Math.ceil(n / 2))
}

/** Closest team to target wins 2 pts; tie → both 0. */
export function lightningTeamScores(guessA, guessB, targetCenter) {
  const target = Number(targetCenter)
  const distA = Math.abs((guessA ?? 50) - target)
  const distB = Math.abs((guessB ?? 50) - target)
  if (distA < distB) {
    return { a: LIGHTNING_POINTS, b: 0, winner: 'a' }
  }
  if (distB < distA) {
    return { a: 0, b: LIGHTNING_POINTS, winner: 'b' }
  }
  return { a: 0, b: 0, winner: null }
}

export function lightningCluesReady(round) {
  return Boolean(round?.clueFinished?.a && round?.clueFinished?.b)
}

export function lightningBothTeamsLocked(round) {
  return round?.teamGuesses?.a != null && round?.teamGuesses?.b != null
}

export function isLightningCaptain(round, uid) {
  if (!round?.captains || !uid) return false
  return round.captains.a === uid || round.captains.b === uid
}

export function lightningCaptainTeam(round, uid) {
  if (round?.captains?.a === uid) return 'a'
  if (round?.captains?.b === uid) return 'b'
  return null
}

export function lightningEligibleGuessers(players, round) {
  if (!round?.captains) return []
  return players.filter((p) => {
    if (!p.team || (p.team !== 'a' && p.team !== 'b')) return false
    return p.id !== round.captains[p.team]
  })
}

export function lightningTeamLocked(round, team) {
  return round?.teamGuesses?.[team] != null
}
