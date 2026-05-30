import { useCallback, useMemo, useState } from 'react'
import { PhaseCountdown } from './CluePhase'
import SpectrumDial from './SpectrumDial'
import { Button } from './ui'
import {
  claimGuesser,
  eligibleGuessers,
  passGuesser,
  requestGuessSubmit,
  setDial,
  teamDisplay,
} from '../lib/game'

export default function GuessingPhase({
  code,
  round,
  players,
  userId,
  onError,
}) {
  const [busy, setBusy] = useState(false)

  const captain = players.find((p) => p.id === round.captainId)
  const guesser = players.find((p) => p.id === round.guesserId)
  const me = players.find((p) => p.id === userId)
  const isCaptain = round.captainId === userId
  const isGuesser = round.guesserId === userId
  const onActiveTeam = me?.team === round.activeTeam

  const eligible = useMemo(
    () => eligibleGuessers(players, round.activeTeam, round.captainId),
    [players, round.activeTeam, round.captainId],
  )
  const multiGuesser = eligible.length > 1
  const canClaim =
    multiGuesser && onActiveTeam && !isCaptain && !round.guesserId
  const canPass = multiGuesser && isGuesser

  const handleDialChange = useCallback(
    (value) => {
      setDial(code, userId, value).catch((err) => onError(err.message))
    },
    [code, userId, onError],
  )

  async function handleClaim() {
    setBusy(true)
    try {
      await claimGuesser(code, userId)
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handlePass() {
    setBusy(true)
    try {
      await passGuesser(code, userId)
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleConfirm() {
    setBusy(true)
    try {
      await requestGuessSubmit(code, userId)
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PhaseCountdown phaseEndsAt={round.phaseEndsAt} label="الوقت المتبقي للتخمين" />

      <section className="rounded-xl bg-violet-50 px-4 py-4 text-center">
        <p className="text-lg font-semibold text-violet-900">
          دور {teamDisplay(round.activeTeam)} — التخمين
        </p>
        <p className="mt-1 text-neutral-700">
          القائد: <span className="font-semibold">{captain?.name ?? '—'}</span>
        </p>
        <p className="mt-1 text-neutral-700">
          المخمّن:{' '}
          <span className="font-semibold">
            {guesser?.name ?? (multiGuesser ? 'لم يُحدَّد بعد' : '—')}
          </span>
          {isGuesser && <span className="mr-1 text-sm text-violet-600">(أنت)</span>}
        </p>
        {!isGuesser && onActiveTeam && !isCaptain && !round.guesserId && multiGuesser && (
          <p className="mt-2 text-sm text-neutral-600">من سيتولى التخمين؟</p>
        )}
        {isGuesser && (
          <p className="mt-2 text-sm text-violet-700">اسحب الدائرة على الشريط ثم اضغط تأكيد</p>
        )}
        {!isGuesser && round.guesserId && (
          <p className="mt-2 text-sm text-neutral-600">تابع حركة المخمّن…</p>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="text-center text-lg font-semibold text-neutral-800">طيف الإجابة</h2>
        <SpectrumDial
          left={round.left}
          right={round.right}
          targetCenter={round.targetCenter}
          showTarget={isCaptain}
          dial={round.dial ?? 50}
          canDrag={isGuesser}
          onDialChange={handleDialChange}
        />
      </section>

      {canClaim && (
        <Button onClick={handleClaim} disabled={busy}>
          أنا سأخمن
        </Button>
      )}

      {canPass && (
        <Button variant="secondary" onClick={handlePass} disabled={busy}>
          تمرير
        </Button>
      )}

      {isGuesser && (
        <Button onClick={handleConfirm} disabled={busy}>
          تأكيد
        </Button>
      )}
    </>
  )
}
