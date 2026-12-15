/**
 * Team A = blue, Team B = red — matches lobby pick buttons (teamA / teamB).
 * Guesser pins cycle within each team; averages use a single team color.
 */

const BLUE_GUESSER_PINS = ['#007996', '#1463d6', '#5845c5', '#12776d', '#374bb2', '#595785']
const RED_GUESSER_PINS = ['#bd3c0a', '#c52246', '#aa267b', '#a85108', '#92315c', '#b12e24']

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
    average: '#103e91',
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
    average: '#9e1522',
  },
}

const LOCKED = '#625974'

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

// Use the entire eligible roster, even if only some players confirm.
export function guesserColors(players) {
  const colors = new Map()
  for (const team of ['a', 'b']) {
    players.filter(p => p.team === team)
      .sort((a,b) => (a.joinOrder ?? 0) - (b.joinOrder ?? 0) || a.id.localeCompare(b.id))
      .forEach((p,i) => colors.set(p.id, getGuesserMarkerColor(team,i)))
  }
  return colors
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
export function buildGuesserDialMarkers(eligible, { valueFor, canDragFor, roster }) {
  const colors = guesserColors(roster ? Object.entries(roster).map(([id,p]) => ({...p,id})) : eligible)
  return eligible.map(p => ({
    id: p.id,
    name: p.name,
    team: p.team,
    value: valueFor(p),
    canDrag: canDragFor(p),
    color: colors.get(p.id),
  }))
}
