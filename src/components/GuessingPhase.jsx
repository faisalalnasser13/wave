import { useCallback, useMemo, useState } from 'react'
import { ClueDisplay } from './CluePhase'
import SpectrumDial from './SpectrumDial'
import { Button } from './ui'
import { eligibleGuessers, setDial, submitGuess } from '../lib/game'

export default function GuessingPhase({ code, round, room, players, userId, onError }) {
  const [busy, setBusy] = useState(false)

  const isCaptain = round.captainId === userId
  const hasClue = Boolean(round.clue?.trim())
  const guessLocked = round.guess != null

  const eligible = useMemo(
    () => eligibleGuessers(players, round.activeTeam, round.captainId),
    [players, round.activeTeam, round.captainId],
  )

  const canGuess = eligible.some((p) => p.id === userId) && !guessLocked

  const markers = useMemo(
    () =>
      eligible.map((p) => ({
        id: p.id,
        name: p.name,
        value: round.dials?.[p.id] ?? 50,
        canDrag: p.id === userId && canGuess,
      })),
    [eligible, round.dials, userId, canGuess],
  )

  const handleDialChange = useCallback(
    (value) => {
      setDial(code, userId, value, room).catch((err) => onError(err.message))
    },
    [code, userId, room, onError],
  )

  async function handleSubmit() {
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
          left={round.left}
          right={round.right}
          targetCenter={round.targetCenter}
          showTarget={isCaptain}
          markers={markers}
          selfId={userId}
          onDialChange={handleDialChange}
        />
      </section>

      {canGuess && (
        <Button onClick={handleSubmit} disabled={busy}>
          تأكيد
        </Button>
      )}
    </>
  )
}
