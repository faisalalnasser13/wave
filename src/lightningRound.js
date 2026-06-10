/** roundSeq values that become duel rounds — keep disjoint from CATEGORY_ROUND_NUMBERS */
export const LIGHTNING_ROUND_NUMBERS = [2]

/** Player-facing name for lightning / duel rounds */
export const DUEL_ROUND_LABEL = 'مبارزة'

/** Shown below the spectrum during duel clue/guess phases */
export const DUEL_SCORING_HINT = 'الفريق الأقرب يحصل على نقطتين'

/** Banner suffix when duel round decides the whole game */
export const DUEL_DECIDER_LABEL = 'جولة فاصلة'

/** Shown below the spectrum on a decider duel */
export const DUEL_DECIDER_SCORING_HINT = 'الفريق الأقرب يفوز باللعبة'

export const LIGHTNING_POINTS = 2

export function isLightningRoundNumber(roundSeq) {
  return LIGHTNING_ROUND_NUMBERS.includes(Number(roundSeq))
}

export function isLightningRound(round) {
  return round?.roundType === 'lightning'
}

export function isLightningDeciderRound(round) {
  return isLightningRound(round) && round?.isDecider === true
}

export function lightningDurationSec(sec) {
  const n = Number(sec)
  if (!Number.isFinite(n)) return 10
  return Math.max(10, Math.ceil(n / 2))
}

/**
 * Closest team to target wins 2 pts.
 * Equal distance → earlier lock wins (tieBreak, no 0–0).
 */
export function lightningTeamScores(guessA, guessB, targetCenter, lockedAtA, lockedAtB) {
  const valA = Number(guessA ?? 50)
  const valB = Number(guessB ?? 50)
  const target = Number(targetCenter)
  const distA = Math.abs(valA - target)
  const distB = Math.abs(valB - target)

  if (distA < distB) {
    return { a: LIGHTNING_POINTS, b: 0, winner: 'a', tieBreak: false, exactGuessMatch: false }
  }
  if (distB < distA) {
    return { a: 0, b: LIGHTNING_POINTS, winner: 'b', tieBreak: false, exactGuessMatch: false }
  }

  const tA = Number(lockedAtA)
  const tB = Number(lockedAtB)
  if (Number.isFinite(tA) && Number.isFinite(tB) && tA !== tB) {
    const exactGuessMatch = valA === valB
    if (tA < tB) {
      return { a: LIGHTNING_POINTS, b: 0, winner: 'a', tieBreak: true, exactGuessMatch }
    }
    return { a: 0, b: LIGHTNING_POINTS, winner: 'b', tieBreak: true, exactGuessMatch }
  }

  return { a: 0, b: 0, winner: null, tieBreak: false, exactGuessMatch: false }
}

/** Reveal copy when equal distance — first lock wins. */
export function duelTieBreakMessage(winnerTeam, teamDisplayName, exactGuessMatch) {
  if (!winnerTeam || !teamDisplayName) return null
  if (exactGuessMatch) {
    return `نفس التخمين بالضبط — فاز ${teamDisplayName} لأنه أكّد أولاً`
  }
  return `نفس المسافة من الهدف — فاز ${teamDisplayName} لأنه أكّد أولاً`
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
