import { useState } from 'react'
import { ClueDisplay } from './CluePhase'
import SpectrumRevealBar from './SpectrumRevealBar'
import { Button } from './ui'
import { getOpposingTeam, submitBet } from '../lib/game'

export default function BettingPhase({ code, round, room, me, onError }) {
  const [busy, setBusy] = useState(false)
  const opposing = getOpposingTeam(room)
  const onOpposingTeam = me?.team === opposing
  const betPlaced = Boolean(round.bet?.direction)
  const hasClue = Boolean(round.clue?.trim())

  async function handleBet(direction) {
    if (!onOpposingTeam || betPlaced) return
    setBusy(true)
    try {
      await submitBet(code, me.id, direction, room)
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <ClueDisplay clue={round.clue} visible={hasClue} />

      <section className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4">
        <SpectrumRevealBar
          left={round.left}
          right={round.right}
          guess={round.guess}
          guesserId={round.guesserId}
          targetCenter={round.targetCenter}
          showTarget={false}
        />
      </section>

      {onOpposingTeam && !betPlaced && (
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="secondary"
            onClick={() => handleBet('left')}
            disabled={busy}
            className="flex flex-col gap-1 py-4"
          >
            <span className="text-2xl">→</span>
            <span className="text-sm">اتجاه «{round.right}»</span>
          </Button>
          <Button
            variant="secondary"
            onClick={() => handleBet('right')}
            disabled={busy}
            className="flex flex-col gap-1 py-4"
          >
            <span className="text-2xl">←</span>
            <span className="text-sm">اتجاه «{round.left}»</span>
          </Button>
        </div>
      )}
    </>
  )
}
