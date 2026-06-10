import { clampSpectrumValue } from './spectrumValue'
import { assignGuesserMarkerColors, getTeamAverageColor } from './teamColors'

/** When 2+ guessers are eligible, confirmations are averaged instead of first-click wins. */
export function usesAverageGuessing(eligibleCount) {
  return eligibleCount >= 2
}

/** Mean of dial positions 0–100, snapped to nearest half-step. */
export function averageDialValues(values) {
  const nums = values
    .filter((v) => v != null && Number.isFinite(Number(v)))
    .map((v) => clampSpectrumValue(v))
  if (nums.length === 0) return { value: 50, count: 0 }
  const sum = nums.reduce((a, b) => a + b, 0)
  return { value: clampSpectrumValue(sum / nums.length), count: nums.length }
}

export function submissionValues(submissions) {
  if (!submissions || typeof submissions !== 'object') return []
  return Object.values(submissions).filter((v) => v != null)
}

/** Live average marker — only when 2+ submissions exist. */
export function liveAverageMarker(submissions) {
  const { value, count } = averageDialValues(submissionValues(submissions))
  if (count < 2) return null
  return { value }
}

export const AVERAGE_MARKER_LABEL = 'متوسط'

export function averageMarkerColorForTeam(team) {
  return getTeamAverageColor(team)
}

/** Pins for guessers who confirmed — used through betting and reveal. */
export function submissionMarkersFromMap(submissions, players) {
  if (!submissions || typeof submissions !== 'object') return []
  return Object.entries(submissions)
    .filter(([, value]) => value != null)
    .map(([id, value]) => {
      const player = players.find((p) => p.id === id)
      return {
        value,
        guesserId: id,
        name: player?.name ?? '—',
        team: player?.team ?? null,
      }
    })
}

export function activeTeamSubmissionMarkers(players, round) {
  if (!round) return []

  const eligible = players.filter(
    (p) => p.team === round.activeTeam && p.id !== round.captainId,
  )
  const eligibleIds = new Set(eligible.map((p) => p.id))

  let markers = []
  const subs = round.guessSubmissions
  if (subs && Object.keys(subs).length > 0) {
    markers = submissionMarkersFromMap(subs, players).filter((m) =>
      eligibleIds.has(m.guesserId),
    )
  } else if (
    !round.guessAverageUsed &&
    round.guesserId &&
    round.guess != null &&
    eligibleIds.has(round.guesserId)
  ) {
    const player = players.find((p) => p.id === round.guesserId)
    markers = [
      {
        value: round.guess,
        guesserId: round.guesserId,
        name: player?.name ?? '—',
        team: player?.team ?? round.activeTeam,
      },
    ]
  }

  return assignGuesserMarkerColors(markers)
}

export function lightningSubmissionMarkers(players, round) {
  const out = []
  for (const team of ['a', 'b']) {
    const subs = round.teamGuessSubmissions?.[team]
    if (subs && Object.keys(subs).length > 0) {
      const teamPlayers = players.filter((p) => p.team === team)
      out.push(...submissionMarkersFromMap(subs, teamPlayers))
      continue
    }
    const g = round.teamGuesses?.[team]
    if (g?.guesserId && g.value != null) {
      const player = players.find((p) => p.id === g.guesserId)
      out.push({
        value: g.value,
        guesserId: g.guesserId,
        name: player?.name ?? '—',
        team,
      })
    }
  }
  return assignGuesserMarkerColors(out)
}

export function lightningAverageMarkerValues(round) {
  return ['a', 'b']
    .filter((team) => round.teamGuesses?.[team]?.averageUsed)
    .map((team) => ({
      id: `avg-${team}`,
      team,
      value: round.teamGuesses[team].value,
    }))
}
