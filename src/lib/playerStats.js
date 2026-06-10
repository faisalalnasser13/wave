import { isLightningRound } from '../lightningRound'
import { scoreBand } from './scoring'

function addDelta(deltas, playerId, field, amount) {
  const n = Number(amount)
  if (!playerId || !Number.isFinite(n) || n <= 0) return
  if (!deltas[playerId]) {
    deltas[playerId] = { hintPoints: 0, markerPoints: 0 }
  }
  deltas[playerId][field] += n
}

function recordMarkerSubmissions(deltas, submissions, target) {
  if (!submissions || typeof submissions !== 'object') return
  for (const [playerId, value] of Object.entries(submissions)) {
    if (value == null) continue
    addDelta(deltas, playerId, 'markerPoints', scoreBand(value, target))
  }
}

function computeMarkerDeltas(round, target) {
  const deltas = {}

  if (isLightningRound(round)) {
    for (const team of ['a', 'b']) {
      const subs = round.teamGuessSubmissions?.[team]
      if (subs && Object.keys(subs).length > 0) {
        recordMarkerSubmissions(deltas, subs, target)
        continue
      }
      const locked = round.teamGuesses?.[team]
      if (locked?.guesserId != null && locked.value != null) {
        addDelta(deltas, locked.guesserId, 'markerPoints', scoreBand(locked.value, target))
      }
    }
    return deltas
  }

  const subs = round.guessSubmissions
  if (subs && Object.keys(subs).length > 0) {
    recordMarkerSubmissions(deltas, subs, target)
    return deltas
  }

  if (round.guesserId != null && round.guess != null) {
    addDelta(deltas, round.guesserId, 'markerPoints', scoreBand(round.guess, target))
  }

  return deltas
}

function computeHintDeltas(round) {
  const deltas = {}

  if (isLightningRound(round)) {
    const pts = round.lightningPoints ?? { a: 0, b: 0 }
    if (round.captains?.a) addDelta(deltas, round.captains.a, 'hintPoints', pts.a)
    if (round.captains?.b) addDelta(deltas, round.captains.b, 'hintPoints', pts.b)
    return deltas
  }

  const band = round.bandPoints ?? round.lastPoints ?? 0
  if (round.captainId) {
    addDelta(deltas, round.captainId, 'hintPoints', band)
  }

  return deltas
}

/** Per-player deltas for one reveal — marker pts use each dial, not averages. */
export function computeRevealStatDeltas(round) {
  const target = round.targetCenter
  const hint = computeHintDeltas(round)
  const marker = computeMarkerDeltas(round, target)

  const merged = { ...hint }
  for (const [playerId, delta] of Object.entries(marker)) {
    if (!merged[playerId]) merged[playerId] = { hintPoints: 0, markerPoints: 0 }
    merged[playerId].markerPoints += delta.markerPoints
  }
  return merged
}

/** Firebase paths to merge after a reveal. */
export function collectRevealStatsUpdate(room, round) {
  const deltas = computeRevealStatDeltas(round)
  const updates = {}

  for (const [playerId, delta] of Object.entries(deltas)) {
    const prev = room.playerStats?.[playerId] ?? {}
    if (delta.hintPoints > 0) {
      updates[`playerStats/${playerId}/hintPoints`] = (prev.hintPoints ?? 0) + delta.hintPoints
    }
    if (delta.markerPoints > 0) {
      updates[`playerStats/${playerId}/markerPoints`] = (prev.markerPoints ?? 0) + delta.markerPoints
    }
  }

  return updates
}

/** Rows for the end-game stats table, highest total first. */
export function buildPlayerStatsRows(players, room) {
  const stats = room?.playerStats ?? {}

  return (players ?? [])
    .filter((p) => p.team === 'a' || p.team === 'b')
    .map((p) => {
      const hintPoints = stats[p.id]?.hintPoints ?? 0
      const markerPoints = stats[p.id]?.markerPoints ?? 0
      return {
        id: p.id,
        name: p.name ?? '—',
        team: p.team,
        hintPoints,
        markerPoints,
        totalPoints: hintPoints + markerPoints,
      }
    })
    .sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints
      return (a.name ?? '').localeCompare(b.name ?? '', 'ar')
    })
}
