import { useCallback, useMemo, useRef, useState } from 'react'
import { ClueDisplay } from './CluePhase'
import SpectrumDial from './SpectrumDial'
import { Button } from './ui'
import { eligibleGuessers, setDial, submitGuess } from '../lib/game'

export default function GuessingPhase({ code, round, spectrum, room, players, userId, onError }) {
  const [busy, setBusy] = useState(false)

  const me = players.find((p) => p.id === userId)
  const hasClue = Boolean(round.clue?.trim())
  const guessLocked = round.guess != null
  const onActiveTeam = me?.team === round.activeTeam
  const isCaptain = round.captainId === userId
  const isGuesser = onActiveTeam && !isCaptain

  const eligible = useMemo(
    () => eligibleGuessers(players, round.activeTeam, round.captainId),
    [players, round.activeTeam, round.captainId],
  )

  const canSubmit = isGuesser && !guessLocked

  const markers = useMemo(
    () =>
      eligible.map((p) => ({
        id: p.id,
        name: p.name,
        value: round.dials?.[p.id] ?? 50,
        canDrag: p.id === userId && canSubmit,
      })),
    [eligible, round.dials, userId, canSubmit],
  )

  const submitter = round.submitRequested
    ? players.find((p) => p.id === round.submitRequested)
    : null

  const lastSentRef = useRef(null)

  const handleDialChange = useCallback(
    (value) => {
      if (lastSentRef.current === value) return
      lastSentRef.current = value
      setDial(code, userId, value).catch((err) => onError(err.message))
    },
    [code, userId, onError],
  )

  async function handleSubmit() {
    if (!canSubmit) return
    setBusy(true)
    try {
      await submitGuess(code, userId)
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
        <SpectrumDial
          left={spectrum.left}
          right={spectrum.right}
          targetCenter={round.targetCenter}
          showTarget={isCaptain}
          markers={markers}
          selfId={userId}
          onDialChange={handleDialChange}
        />
      </section>

      {!guessLocked && onActiveTeam && (
        <section className="flex flex-col gap-2">
          {canSubmit && (
            <Button onClick={handleSubmit} disabled={busy}>
              تأكيد
            </Button>
          )}
          {isCaptain && (
            <p className="rounded-xl bg-violet-50 px-4 py-3 text-center text-sm text-violet-900">
              أنت القائد — زملاؤك يخمّنون. أول «تأكيد» يُحتسب.
            </p>
          )}
          {isGuesser && submitter && submitter.id !== userId && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-center text-sm font-medium text-amber-900">
              {submitter.name} يؤكد التخمين… — يمكنك التأكيد أيضاً (أول تأكيد يفوز)
            </p>
          )}
          {isGuesser && !submitter && eligible.length > 1 && (
            <p className="text-center text-sm text-neutral-500">
              {eligible.length} مخمّنين — اسحب دبوسك ثم اضغط تأكيد
            </p>
          )}
        </section>
      )}
    </>
  )
}
