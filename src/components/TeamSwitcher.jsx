import { useState } from 'react'
import { setPlayerTeam, teamDisplay } from '../lib/game'
import { Button } from './ui'

export default function TeamSwitcher({ code, userId, team, room, compact = false }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function pickTeam(nextTeam) {
    if (busy || team === nextTeam) return
    setBusy(true)
    setError(null)
    try {
      await setPlayerTeam(code, userId, nextTeam)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`flex flex-col gap-2 ${compact ? '' : 'rounded-xl border border-neutral-200 bg-white p-4'}`}>
      {!compact && <h2 className="text-sm font-semibold text-neutral-800">فريقك</h2>}
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant={team === 'a' ? 'teamA' : 'secondary'}
          className={`!min-h-11 ${team === 'a' ? 'ring-2 ring-sky-400' : ''}`}
          onClick={() => pickTeam('a')}
          disabled={busy}
        >
          {teamDisplay('a', room)}
        </Button>
        <Button
          variant={team === 'b' ? 'teamB' : 'secondary'}
          className={`!min-h-11 ${team === 'b' ? 'ring-2 ring-rose-400' : ''}`}
          onClick={() => pickTeam('b')}
          disabled={busy}
        >
          {teamDisplay('b', room)}
        </Button>
      </div>
      {error && <p className="text-center text-xs text-red-600">{error}</p>}
    </section>
  )
}
