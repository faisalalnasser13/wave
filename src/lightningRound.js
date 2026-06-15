import { scoreBand } from './lib/scoring.js'

/** Player-facing name for lightning / duel rounds */
export const DUEL_ROUND_LABEL = 'مبارزة'

/** Shown below the duel banner — how the round works */
export const DUEL_RULE_HINT = 'كل قائد يعطي تلميحاً'

/** Shown below the spectrum during duel clue/guess phases */
export const DUEL_SCORING_HINT = 'الأقرب داخل الهدف يحصل على نقاط التصويبة — والآخر صفر'

/** Banner suffix when duel round decides the whole game */
export const DUEL_DECIDER_LABEL = 'جولة فاصلة'

/** Shown below the spectrum on a decider duel */
export const DUEL_DECIDER_SCORING_HINT = 'الأقرب داخل الهدف يفوز باللعبة'

/** Points when the opposing captain fails to submit a duel clue before time runs out. */
export const LIGHTNING_CLUE_TIMEOUT_POINTS = 1

export function isLightningRound(round) {
  return round?.roundType === 'lightning'
}

export function isLightningDeciderRound(round) {
  return isLightningRound(round) && round?.isDecider === true
}

/**
 * Band scoring: closer team gets scoreBand(guess); loser gets 0.
 * Both outside target → 0–0. Equal distance → first lock wins band points.
 */
export function lightningTeamScores(guessA, guessB, targetCenter, lockedAtA, lockedAtB) {
  const valA = Number(guessA ?? 50)
  const valB = Number(guessB ?? 50)
  const target = Number(targetCenter)
  const distA = Math.abs(valA - target)
  const distB = Math.abs(valB - target)
  const bandA = scoreBand(valA, target)
  const bandB = scoreBand(valB, target)

  if (bandA === 0 && bandB === 0) {
    return { a: 0, b: 0, winner: null, tieBreak: false, exactGuessMatch: valA === valB }
  }

  if (distA < distB) {
    return { a: bandA, b: 0, winner: 'a', tieBreak: false, exactGuessMatch: false }
  }
  if (distB < distA) {
    return { a: 0, b: bandB, winner: 'b', tieBreak: false, exactGuessMatch: false }
  }

  const tA = Number(lockedAtA)
  const tB = Number(lockedAtB)
  const exactGuessMatch = valA === valB
  if (Number.isFinite(tA) && Number.isFinite(tB) && tA !== tB) {
    const band = bandA
    if (tA < tB) {
      return { a: band, b: 0, winner: 'a', tieBreak: true, exactGuessMatch }
    }
    return { a: 0, b: band, winner: 'b', tieBreak: true, exactGuessMatch }
  }

  return { a: 0, b: 0, winner: null, tieBreak: false, exactGuessMatch }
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
