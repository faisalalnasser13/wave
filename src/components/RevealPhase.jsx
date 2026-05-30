import { PhaseCountdown } from './CluePhase'
import SpectrumRevealBar from './SpectrumRevealBar'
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
      <PhaseCountdown phaseEndsAt={round.phaseEndsAt} label="الانتقال للجولة التالية" />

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

      <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4">
        <h3 className="text-center font-semibold text-neutral-800">ملخص النقاط</h3>
        <div className="space-y-2 text-center text-neutral-700">
          <p>
            {teamDisplay(activeTeam)}:{' '}
            <span className="font-bold text-violet-700">{bandPoints}</span> نقطة (التخمين)
          </p>
          <p>
            {teamDisplay(opposing)}:{' '}
            <span className="font-bold text-violet-700">{betPoints}</span> نقطة (الرهان)
            {round.bet?.direction ? (
              <span className="text-sm text-neutral-500">
                {' '}
                — {round.betCorrect ? 'صحيح ✓' : 'خطأ'}
              </span>
            ) : (
              <span className="text-sm text-neutral-500"> — لم يُراهن</span>
            )}
          </p>
        </div>
        <div className="mt-2 flex justify-center gap-8 border-t border-neutral-100 pt-3">
          <div>
            <p className="text-xs text-neutral-500">الفريق أ</p>
            <p className="text-2xl font-bold text-sky-700">{scores.a}</p>
          </div>
          <div>
            <p className="text-xs text-neutral-500">الفريق ب</p>
            <p className="text-2xl font-bold text-rose-700">{scores.b}</p>
          </div>
        </div>
      </section>

      <Button onClick={handleContinue} disabled={busy}>
        الجولة التالية
      </Button>
    </>
  )
}
