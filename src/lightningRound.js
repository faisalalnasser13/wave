import { scoreBand } from './lib/scoring.js'

export function isLightningRound(round) {
  return round?.roundType === 'lightning'
}

// Both teams earn their own band points regardless of distance or submission order.
export function lightningTeamScores(guessA, guessB, targetCenter) {
  return { a: scoreBand(guessA, targetCenter), b: scoreBand(guessB, targetCenter) }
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

export function canJoinGuessing(round, team, now = Date.now()) {
  if (!isLightningRound(round) || round.phase !== 'guessing' || !['a','b'].includes(team)) return false
  if (round.phaseEndsAt != null && now >= round.phaseEndsAt) return false
  if (lightningBothTeamsLocked(round) || !round.clueFinished?.[team]) return false
  return !lightningTeamLocked(round, team) || round.teamGuesses[team].noGuess === true
}

// Once guessing starts, the round owns the roster. Older rounds only have dials.
export function isRoundGuesser(round, uid, team) {
  if (!round?.captains || !['a','b'].includes(team) || round.captains[team] === uid) return false
  if (round.guessers) return round.guessers[uid]?.team === team
  if (round.phase === 'guessing') return round.dials?.[uid] != null
  return true
}

export function lightningEligibleGuessers(players, round) {
  const eligible = players.filter(p => isRoundGuesser(round, p.id, p.team))
  // A confirmed choice survives a disconnect even after presence cleanup.
  for (const [id, p] of Object.entries(round?.guessers ?? {})) {
    if (round.teamGuessSubmissions?.[p.team]?.[id] != null && !eligible.some(m => m.id === id)) {
      eligible.push({ ...p, id })
    }
  }
  return eligible
}

export function lightningTeamLocked(round, team) {
  return round?.teamGuesses?.[team] != null
}
