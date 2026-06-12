import { isLightningRound } from '../lightningRound'

export const LIGHTNING_CHANCE = 0.4
export const CATEGORY_CHANCE = 0.2
export const LIGHTNING_MIN_ROUND_SEQ = 3

export function isRegularRound(round) {
  return round?.roundType === 'normal' || round?.roundType === 'category'
}

/** Upcoming round type from roundSeq (1-based). */
export function rollNextRoundType(roundSeq, rng = Math.random) {
  const seq = Number(roundSeq)
  if (seq <= 2) {
    return rng() < CATEGORY_CHANCE ? 'category' : 'normal'
  }
  const u = rng()
  if (u < LIGHTNING_CHANCE) return 'lightning'
  if (u < LIGHTNING_CHANCE + CATEGORY_CHANCE) return 'category'
  return 'normal'
}

function opposingTeam(team) {
  return team === 'a' ? 'b' : 'a'
}

/**
 * Which team plays the next regular round (normal or category) after this one ends.
 * Lightning freezes the pointer — safe for consecutive duels.
 */
export function pendingRegularTeamAfterRound(round, room) {
  if (isRegularRound(round)) {
    return opposingTeam(round.activeTeam)
  }
  if (isLightningRound(round) && !round?.isDecider) {
    return room?.nextActiveTeam ?? 'a'
  }
  return room?.nextActiveTeam ?? opposingTeam(round?.activeTeam ?? 'a')
}

/** Persisted pointer after scheduling the upcoming round. */
export function nextActiveTeamAfterScheduling(roundType, pendingTeam) {
  if (roundType === 'lightning') return pendingTeam
  return opposingTeam(pendingTeam)
}
