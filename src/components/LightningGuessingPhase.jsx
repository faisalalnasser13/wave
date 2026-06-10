import { useCallback, useMemo, useRef, useState } from 'react'
import { DEFAULT_THEME } from '../categoryThemes'
import { liveAverageMarker, usesAverageGuessing } from '../lib/guessAverage'
import { ClueDisplay } from './CluePhase'
import SpectrumDial from './SpectrumDial'
import { Button } from './ui'
import {
  lightningEligibleGuessers,
  lightningTeamLocked,
  setDial,
  submitLightningGuess,
  teamDisplay,
} from '../lib/game'

export default function LightningGuessingPhase({
  code,
  round,
  spectrum,
  room,
  players,
  userId,
  onError,
  theme = DEFAULT_THEME,
}) {
  const [busy, setBusy] = useState(false)

  const me = players.find((p) => p.id === userId)
  const myTeam = me?.team
  const myClue = myTeam ? round.clues?.[myTeam] : ''
  const isCaptain = myTeam && round.captains?.[myTeam] === userId
  const teamLocked = myTeam ? lightningTeamLocked(round, myTeam) : true
  const teamSubs = myTeam ? round.teamGuessSubmissions?.[myTeam] ?? {} : {}
  const hasSubmitted = teamSubs[userId] != null
  const canSubmit = myTeam && !isCaptain && !teamLocked && !hasSubmitted

  const eligible = useMemo(
    () => lightningEligibleGuessers(players, round),
    [players, round],
  )

  const myTeamEligible = useMemo(
    () => (myTeam ? eligible.filter((p) => p.team === myTeam) : []),
    [eligible, myTeam],
  )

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
    return ['a', 'b']
      .map((team) => {
        const teamEligible = eligible.filter((p) => p.team === team)
        if (!usesAverageGuessing(teamEligible.length)) return null
        const subs = round.teamGuessSubmissions?.[team] ?? {}
        const avg = liveAverageMarker(subs)
        if (!avg) return null
        return { id: `avg-${team}`, value: avg.value }
      })
      .filter(Boolean)
  }, [eligible, round.teamGuessSubmissions])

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
      await submitLightningGuess(code, userId)
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const otherTeam = myTeam === 'a' ? 'b' : 'a'
  const otherLocked = lightningTeamLocked(round, otherTeam)
  const myTeamSubmitted = myTeamEligible.filter((p) => teamSubs[p.id] != null).length
  const myTeamMulti = usesAverageGuessing(myTeamEligible.length)

  return (
    <>
      {myTeam && (
        <ClueDisplay clue={myClue} visible={Boolean(myClue?.trim())} theme={theme} />
      )}

      <section className={`flex flex-col gap-4 rounded-xl border p-4 ${theme.card}`}>
        <SpectrumDial
          left={spectrum.left}
          right={spectrum.right}
          targetCenter={round.targetCenter}
          showTarget={false}
          markers={markers}
          averageMarkers={averageMarkers}
          selfId={userId}
          onDialChange={handleDialChange}
        />
      </section>

      {canSubmit && (
        <Button onClick={handleSubmit} disabled={busy} className={theme.primaryBtn}>
          تأكيد
        </Button>
      )}

      {myTeam && hasSubmitted && myTeamMulti && !teamLocked && (
        <p className="rounded-xl bg-neutral-700/60 px-4 py-3 text-center text-sm text-orange-200">
          تم تأكيد تخمينك — بانتظار فريقك ({myTeamSubmitted}/{myTeamEligible.length})
        </p>
      )}

      {myTeam && teamLocked && (
        <p className="rounded-xl bg-neutral-700/60 px-4 py-3 text-center text-sm text-orange-200">
          تم تأكيد تخمين {teamDisplay(myTeam, room)}
          {!otherLocked && ' — بانتظار الفريق الآخر'}
        </p>
      )}

      {myTeam && !isCaptain && !teamLocked && !hasSubmitted && myTeamMulti && (
        <p className="text-center text-sm text-neutral-400">
          {myTeamEligible.length} مخمّنين في فريقك — يُحتسب المتوسط
        </p>
      )}
    </>
  )
}
