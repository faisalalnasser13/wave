import { useState } from 'react'
import BetButtons from './BetButtons'
import { ClueDisplay } from './CluePhase'
import SpectrumRevealBar from './SpectrumRevealBar'
import { getOpposingTeam, submitBet } from '../lib/game'

export default function BettingPhase({ code, round, spectrum, room, me, onError }) {
  const [busy, setBusy] = useState(false)
  const opposing = getOpposingTeam(room)
  const onOpposingTeam = me?.team === opposing
  const chosen = round.bet?.direction ?? null
  const betPlaced = chosen != null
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

  const prompt = onOpposingTeam
    ? betPlaced
      ? 'تم اختيار الاتجاه'
      : 'راهن: إلى أي جهة يقع الهدف؟'
    : 'الفريق المنافس يراهن على اتجاه الهدف'

  return (
    <>
      <ClueDisplay clue={round.clue} visible={hasClue} />

      <section className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4">
        <SpectrumRevealBar
          left={spectrum.left}
          right={spectrum.right}
          guess={round.guess}
          guesserId={round.guesserId}
          targetCenter={round.targetCenter}
          showTarget={false}
        />
      </section>

      <section className="flex flex-col gap-2">
        <p className="text-center text-sm font-medium text-neutral-600">{prompt}</p>
        <BetButtons
          spectrum={spectrum}
          chosen={chosen}
          interactive={onOpposingTeam}
          busy={busy}
          onBet={handleBet}
        />
      </section>
    </>
  )
}

