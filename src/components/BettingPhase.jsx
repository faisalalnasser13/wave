import { useState } from 'react'
import { PhaseCountdown } from './CluePhase'
import SpectrumRevealBar from './SpectrumRevealBar'
import { Button } from './ui'
import { getOpposingTeam, submitBet, teamDisplay } from '../lib/game'

export default function BettingPhase({ code, round, room, me, onError }) {
  const [busy, setBusy] = useState(false)
  const opposing = getOpposingTeam(room)
  const onOpposingTeam = me?.team === opposing
  const betPlaced = Boolean(round.bet?.direction)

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
      <PhaseCountdown phaseEndsAt={round.phaseEndsAt} label="الوقت المتبقي للتخمين / الرهان" />

      <section className="rounded-xl bg-amber-50 px-4 py-4 text-center">
        <p className="text-lg font-semibold text-amber-900">مرحلة الرهان</p>
        <p className="mt-1 text-sm text-neutral-700">
          {teamDisplay(opposing)}: أين الهدف بالنسبة للتخمين؟
        </p>
        {!onOpposingTeam && (
          <p className="mt-2 text-sm text-neutral-600">انتظر رهان الفريق المنافس…</p>
        )}
        {betPlaced && (
          <p className="mt-2 text-sm font-medium text-emerald-700">تم تثبيت الرهان</p>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="text-center text-lg font-semibold text-neutral-800">التخمين مقفل</h2>
        <SpectrumRevealBar
          left={round.left}
          right={round.right}
          guess={round.guess}
          targetCenter={round.targetCenter}
          showTarget={false}
        />
      </section>

      {onOpposingTeam && !betPlaced && (
        <div className="grid grid-cols-2 gap-3">
          {/* RTL: left word is visual right → arrow points right for "left" */}
          <Button
            variant="secondary"
            onClick={() => handleBet('left')}
            disabled={busy}
            className="flex flex-col gap-1 py-4"
          >
            <span className="text-2xl">→</span>
            <span className="text-sm">اتجاه «{round.left}»</span>
          </Button>
          <Button
            variant="secondary"
            onClick={() => handleBet('right')}
            disabled={busy}
            className="flex flex-col gap-1 py-4"
          >
            <span className="text-2xl">←</span>
            <span className="text-sm">اتجاه «{round.right}»</span>
          </Button>
        </div>
      )}
    </>
  )
}
