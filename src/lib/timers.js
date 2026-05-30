export const TIMERS = {
  clueSec: 45,
  guessSec: 60,
  betSec: 30,
}

export function phaseEndTimestamp(secondsFromNow) {
  if (secondsFromNow == null) return null
  return Date.now() + secondsFromNow * 1000
}
