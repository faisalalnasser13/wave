import { isCategoryRound } from '../categoryRounds'
import { DUEL_ROUND_LABEL, isLightningRound } from '../lightningRound'
import { getOpposingTeam, teamDisplay } from './game'

export function getPhaseStatus(round, room, players, userId) {
  if (!round) return null

  const captain = players.find((p) => p.id === round.captainId)
  const activeTeam = round.activeTeam
  const opposing = room ? getOpposingTeam(room) : null
  const lightningRound = isLightningRound(round)

  if (lightningRound) {
    const captainA = players.find((p) => p.id === round.captains?.a)
    const captainB = players.find((p) => p.id === round.captains?.b)

    switch (round.phase) {
      case 'clue': {
        const hinting = [captainA, captainB].filter(Boolean).map((p) => p.name).join(' · ')
        return {
          headline: hinting
            ? `${DUEL_ROUND_LABEL} — ${hinting} يلمّح`
            : `${DUEL_ROUND_LABEL} — القائدان يلمّحان`,
          hasTimer: true,
          tone: 'violet',
        }
      }
      case 'guessing':
        return {
          headline: `${DUEL_ROUND_LABEL} — الفريقان يخمّن`,
          hasTimer: true,
          tone: 'violet',
        }
      case 'reveal':
        return null
      default:
        return null
    }
  }

  switch (round.phase) {
    case 'clue': {
      const name = captain?.name ?? '—'
      return {
        headline: `${name} يلمّح`,
        hasTimer: true,
        tone: 'violet',
      }
    }
    case 'guessing':
      return {
        headline: `${teamDisplay(activeTeam, room)} يخمّن`,
        hasTimer: true,
        tone: 'violet',
      }
    case 'betting':
      return {
        headline: `${teamDisplay(opposing, room)} يراهن`,
        hasTimer: true,
        tone: 'amber',
      }
    case 'reveal':
      return null
    default:
      return null
  }
}
