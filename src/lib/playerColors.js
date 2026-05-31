/** Stable per-player colors for the whole game session (derived from uid). */
export const PLAYER_COLORS = [
  { pin: 'bg-violet-600', border: 'border-violet-600', text: 'text-violet-700' },
  { pin: 'bg-sky-600', border: 'border-sky-600', text: 'text-sky-700' },
  { pin: 'bg-emerald-600', border: 'border-emerald-600', text: 'text-emerald-700' },
  { pin: 'bg-amber-600', border: 'border-amber-600', text: 'text-amber-700' },
  { pin: 'bg-rose-600', border: 'border-rose-600', text: 'text-rose-700' },
  { pin: 'bg-fuchsia-600', border: 'border-fuchsia-600', text: 'text-fuchsia-700' },
  { pin: 'bg-teal-600', border: 'border-teal-600', text: 'text-teal-700' },
  { pin: 'bg-orange-600', border: 'border-orange-600', text: 'text-orange-700' },
]

export function getPlayerColor(uid) {
  let hash = 0
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0
  }
  return PLAYER_COLORS[hash % PLAYER_COLORS.length]
}
