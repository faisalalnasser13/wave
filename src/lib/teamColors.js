/**
 * Team A = blue, Team B = red — matches lobby pick buttons (teamA / teamB).
 * Guesser pins cycle within each team; averages use a single team color.
 */

const BLUE_GUESSER_PINS = [
  { pin: 'bg-sky-400', border: 'border-sky-400', text: 'text-sky-500' },
  { pin: 'bg-slate-600', border: 'border-slate-600', text: 'text-slate-600' },
]

const RED_GUESSER_PINS = [
  { pin: 'bg-orange-500', border: 'border-orange-500', text: 'text-orange-600' },
  { pin: 'bg-amber-500', border: 'border-amber-500', text: 'text-amber-600' },
]

export const TEAM_COLORS = {
  a: {
    side: 'blue',
    pickBtn:
      'border-2 border-blue-600 bg-blue-50 text-blue-900 hover:bg-blue-100',
    pickRing: 'ring-2 ring-blue-400',
    row: 'border-2 border-blue-600 bg-blue-50',
    score: 'text-blue-700',
    nameRing: 'ring-2 ring-blue-500 ring-offset-1',
    nameText: 'text-blue-900',
    teamLabel: 'text-blue-600',
    guesserPins: BLUE_GUESSER_PINS,
    average: {
      pin: 'bg-blue-900',
      border: 'border-blue-900',
      text: 'text-blue-900',
    },
  },
  b: {
    side: 'red',
    pickBtn: 'border-2 border-red-600 bg-red-50 text-red-900 hover:bg-red-100',
    pickRing: 'ring-2 ring-red-400',
    row: 'border-2 border-red-600 bg-red-50',
    score: 'text-red-700',
    nameRing: 'ring-2 ring-red-500 ring-offset-1',
    nameText: 'text-red-900',
    teamLabel: 'text-red-600',
    guesserPins: RED_GUESSER_PINS,
    average: {
      pin: 'bg-red-800',
      border: 'border-red-800',
      text: 'text-red-800',
    },
  },
}

const LOCKED = {
  pin: 'bg-neutral-500',
  border: 'border-neutral-500',
  text: 'text-neutral-600',
}

export function getTeamColors(team) {
  if (team === 'a' || team === 'b') return TEAM_COLORS[team]
  return null
}

/** Pin + text for guesser index within a team (0 = first color, then cycles). */
export function getGuesserMarkerColor(team, index = 0) {
  const theme = getTeamColors(team)
  if (!theme) return LOCKED
  const pins = theme.guesserPins
  return pins[((index % pins.length) + pins.length) % pins.length]
}

export function getTeamAverageColor(team) {
  return getTeamColors(team)?.average ?? LOCKED
}

/** Assign cycling guesser colors to markers that have guesserId + team. */
export function assignGuesserMarkerColors(markers) {
  if (!markers?.length) return markers ?? []

  const byTeam = { a: [], b: [] }
  for (const m of markers) {
    if (m.team === 'a' || m.team === 'b') byTeam[m.team].push(m)
  }

  for (const team of ['a', 'b']) {
    byTeam[team]
      .sort((x, y) => (x.guesserId ?? '').localeCompare(y.guesserId ?? ''))
      .forEach((m, index) => {
        m.color = getGuesserMarkerColor(team, index)
      })
  }

  return markers
}

export function playerRowClasses(team) {
  const theme = getTeamColors(team)
  if (!theme) return 'rounded-xl border border-neutral-200 bg-white'
  return `rounded-xl ${theme.row}`
}

export function playerNameClasses(team) {
  const theme = getTeamColors(team)
  if (!theme) return 'font-medium text-neutral-800'
  return `font-medium ${theme.nameText}`
}

export function playerTeamLabelClasses(team) {
  const theme = getTeamColors(team)
  if (!theme) return 'text-sm text-neutral-500'
  return `text-sm font-medium ${theme.teamLabel}`
}

/** Dial markers with stable per-team color index (sorted by player id). */
export function buildGuesserDialMarkers(eligible, { valueFor, canDragFor }) {
  const sortedByTeam = { a: [], b: [] }
  for (const p of eligible) {
    if (p.team === 'a' || p.team === 'b') sortedByTeam[p.team].push(p)
  }
  for (const team of ['a', 'b']) {
    sortedByTeam[team].sort((x, y) => x.id.localeCompare(y.id))
  }

  return eligible.map((p) => {
    const team = p.team === 'a' || p.team === 'b' ? p.team : null
    const teamList = team ? sortedByTeam[team] : []
    const guesserIndex = teamList.findIndex((x) => x.id === p.id)
    return {
      id: p.id,
      name: p.name,
      team,
      guesserIndex: guesserIndex >= 0 ? guesserIndex : 0,
      value: valueFor(p),
      canDrag: canDragFor(p),
      color: team ? getGuesserMarkerColor(team, guesserIndex) : undefined,
    }
  })
}
