import { useCallback, useMemo, useRef, useState } from 'react'
import { DEFAULT_THEME } from '../categoryThemes'
import { liveAverageMarker, usesAverageGuessing } from '../lib/guessAverage'
import { ClueDisplay } from './CluePhase'
import SpectrumDial from './SpectrumDial'
import { Button } from './ui'
import { eligibleGuessers, setDial, submitGuess } from '../lib/game'

export default function GuessingPhase({
  code,
  round,
  spectrum,
  players,
  userId,
  onError,
  theme = DEFAULT_THEME,
}) {
  const [busy, setBusy] = useState(false)

  const me = players.find((p) => p.id === userId)
  const hasClue = Boolean(round.clue?.trim())
  const guessLocked = round.guess != null
  const onActiveTeam = me?.team === round.activeTeam
  const isCaptain = round.captainId === userId
  const isGuesser = onActiveTeam && !isCaptain
  const submissions = round.guessSubmissions ?? {}
  const hasSubmitted = submissions[userId] != null

  const eligible = useMemo(
    () => eligibleGuessers(players, round.activeTeam, round.captainId),
    [players, round.activeTeam, round.captainId],
  )

  const multiGuesser = usesAverageGuessing(eligible.length)
  const canSubmit = isGuesser && !guessLocked && !hasSubmitted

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

  const averageMarkers = useMemo(() => {
    if (!multiGuesser) return []
    const avg = liveAverageMarker(submissions)
    return avg ? [{ id: 'avg-active', value: avg.value }] : []
  }, [multiGuesser, submissions])

  const submittedCount = eligible.filter((p) => submissions[p.id] != null).length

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
      <ClueDisplay clue={round.clue} visible={hasClue} theme={theme} />

      <section className={`flex flex-col gap-4 rounded-xl border p-4 ${theme.card}`}>
        <SpectrumDial
          left={spectrum.left}
          right={spectrum.right}
          targetCenter={round.targetCenter}
          showTarget={isCaptain}
          markers={markers}
          averageMarkers={averageMarkers}
          selfId={userId}
          onDialChange={handleDialChange}
        />
      </section>

      {!guessLocked && onActiveTeam && (
        <section className="flex flex-col gap-2">
          {canSubmit && (
            <Button onClick={handleSubmit} disabled={busy} className={theme.primaryBtn}>
              تأكيد
            </Button>
          )}
          {hasSubmitted && multiGuesser && (
            <p className={`rounded-xl px-4 py-3 text-center text-sm ${theme.phaseViolet}`}>
              تم تأكيد تخمينك — بانتظار زملائك ({submittedCount}/{eligible.length})
            </p>
          )}
          {isCaptain && multiGuesser && (
            <p className={`rounded-xl px-4 py-3 text-center text-sm ${theme.phaseViolet}`}>
              أنت القائد — يُحتسب متوسط تأكيدات المخمّنين ({submittedCount}/{eligible.length})
            </p>
          )}
          {isCaptain && !multiGuesser && (
            <p className={`rounded-xl px-4 py-3 text-center text-sm ${theme.phaseViolet}`}>
              أنت القائد — زملاؤك يخمّنون
            </p>
          )}
          {isGuesser && multiGuesser && !hasSubmitted && (
            <p className="text-center text-sm text-neutral-500">
              {eligible.length} مخمّنين — اسحب دبوسك ثم اضغط تأكيد (يُحتسب المتوسط)
            </p>
          )}
        </section>
      )}
    </>
  )
}
