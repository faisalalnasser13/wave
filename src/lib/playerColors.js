import { getGuesserMarkerColor, getTeamColors } from './teamColors'

/** @deprecated Use getGuesserMarkerColor(team, index) for spectrum markers. */
export function getPlayerColor(uid, team = null, index = 0) {
  if (team === 'a' || team === 'b') {
    return getGuesserMarkerColor(team, index)
  }
  return getTeamColors('a').guesserPins[0]
}
