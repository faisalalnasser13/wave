import { useCallback, useMemo, useRef, useState } from 'react'
import { DEFAULT_THEME } from '../categoryThemes'
import { DUEL_DECIDER_SCORING_HINT, DUEL_SCORING_HINT } from '../lightningRound'
import { liveAverageMarker, usesAverageGuessing } from '../lib/guessAverage'
import { buildGuesserDialMarkers } from '../lib/teamColors'
import { ClueDisplay } from './CluePhase'
import SpectrumDial from './SpectrumDial'
import { Button } from './ui'
import {
  lightningEligibleGuessers,
  lightningTeamLocked,
  setDial,
  submitLightningGuess,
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
  isDecider = false,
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

  const allTeamSubs = round.teamGuessSubmissions ?? {}

  const markers = useMemo(
    () =>
      buildGuesserDialMarkers(eligible, {
        valueFor: (p) => {
          const teamSub = allTeamSubs[p.team]?.[p.id]
          return teamSub != null ? teamSub : round.dials?.[p.id] ?? 50
        },
        canDragFor: (p) => p.id === userId && canSubmit,
      }),
    [eligible, allTeamSubs, round.dials, userId, canSubmit],
  )

  const averageMarkers = useMemo(() => {
    return ['a', 'b']
      .map((team) => {
        const teamEligible = eligible.filter((p) => p.team === team)
        if (!usesAverageGuessing(teamEligible.length)) return null
        const subs = round.teamGuessSubmissions?.[team] ?? {}
        const avg = liveAverageMarker(subs)
        if (!avg) return null
        return { id: `avg-${team}`, value: avg.value, team }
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

  return (
    <>
      {myTeam && (
        <ClueDisplay clue={myClue} visible={Boolean(myClue?.trim())} theme={theme} />
      )}

      <section className={`flex flex-col gap-3 rounded-xl border p-4 ${theme.card}`}>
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
        <p className={`text-center text-sm ${theme.pageSubtitle ?? 'text-neutral-500'}`}>
          {isDecider ? DUEL_DECIDER_SCORING_HINT : DUEL_SCORING_HINT}
        </p>
      </section>

      {canSubmit && (
        <Button onClick={handleSubmit} disabled={busy} className={theme.primaryBtn}>
          تأكيد
        </Button>
      )}
    </>
  )
}
