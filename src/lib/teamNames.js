// Blue and coral stay in fixed slots across all three matchups.
export const TEAM_NAME_PAIRS = [
  { a: 'البرق', b: 'اللهب' },
  { a: 'الموج', b: 'البركان' },
  { a: 'الثلج', b: 'الشمس' },
]

export function randomTeamNames(random = Math.random) {
  return { ...TEAM_NAME_PAIRS[Math.floor(random() * TEAM_NAME_PAIRS.length)] }
}

export function validPair(names) {
  return TEAM_NAME_PAIRS.find(pair => pair.a === names?.a && pair.b === names?.b)
}

// Keep older clients' names off screen while the host updates the shared room.
export function getTeamNames(room) {
  return validPair(room?.teamNames) ?? TEAM_NAME_PAIRS[0]
}
