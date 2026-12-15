import { TeamBadge } from './TeamCrest'
import { useState } from 'react'
import { setPlayerTeam } from '../lib/game'
import { getTeamColors } from '../lib/teamColors'
import { Button } from './ui'

export default function TeamSwitcher({ code, userId, team, room, compact = false, onTeamChange }) {
  const [error, setError] = useState(null)

  async function pickTeam(nextTeam) {
    if (team === nextTeam) return
    setError(null)
    onTeamChange?.(nextTeam)
    try {
      await setPlayerTeam(code, userId, nextTeam)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className={`flex flex-col gap-2 ${compact ? '' : 'rounded-xl border border-neutral-200 bg-white p-4'}`}>
      {!compact && <h2 className="text-sm font-semibold text-neutral-800">فريقك</h2>}
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant={team === 'a' ? 'teamA' : 'secondary'}
          className={`!min-h-11 ${team === 'a' ? getTeamColors('a').pickRing : ''}`}
          onClick={() => pickTeam('a')}
        >
          <TeamBadge room={room} team="a" />
        </Button>
        <Button
          variant={team === 'b' ? 'teamB' : 'secondary'}
          className={`!min-h-11 ${team === 'b' ? getTeamColors('b').pickRing : ''}`}
          onClick={() => pickTeam('b')}
        >
          <TeamBadge room={room} team="b" />
        </Button>
      </div>
      {error && <p className="text-center text-xs text-red-600">{error}</p>}
    </section>
  )
}
