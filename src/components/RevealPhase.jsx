import SpectrumRevealBar from './SpectrumRevealBar'
import Scoreboard from './Scoreboard'
import { Button } from './ui'
import { getOpposingTeam, getScores, requestNextRound, teamDisplay } from '../lib/game'

export default function RevealPhase({ code, room, round, onError, busy, setBusy }) {
  const scores = getScores(room)
  const activeTeam = round.activeTeam
  const opposing = getOpposingTeam(room)
  const bandPoints = round.bandPoints ?? round.lastPoints ?? 0
  const betPoints = round.betPoints ?? 0

  async function handleContinue() {
    setBusy(true)
    try {
      await requestNextRound(code)
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Scoreboard scores={scores} large />

      <section className="rounded-xl bg-violet-50 px-4 py-4 text-center">
        <p className="text-xl font-bold text-violet-900">كشف الهدف!</p>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="text-center text-lg font-semibold text-neutral-800">النتيجة</h2>
        <SpectrumRevealBar
          left={round.left}
          right={round.right}
          guess={round.guess}
          targetCenter={round.targetCenter}
          showTarget
          animateTarget
        />
      </section>

      <section className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-white p-4 text-center text-neutral-700">
        <h3 className="font-semibold text-neutral-800">نقاط هذه الجولة</h3>
        <p>
          {teamDisplay(activeTeam)}:{' '}
          <span className="font-bold text-violet-700">{bandPoints}</span> (التخمين)
        </p>
        <p>
          {teamDisplay(opposing)}:{' '}
          <span className="font-bold text-violet-700">{betPoints}</span> (الرهان)
          {round.bet?.direction ? (
            <span className="text-sm text-neutral-500">
              {' '}
              — {round.betCorrect ? 'صحيح ✓' : 'خطأ'}
            </span>
          ) : (
            <span className="text-sm text-neutral-500"> — لم يُراهن</span>
          )}
        </p>
      </section>

      <Button onClick={handleContinue} disabled={busy}>
        الجولة التالية
      </Button>
    </>
  )
}
