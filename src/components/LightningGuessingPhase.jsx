import { dialValue } from '../lib/spectrumValue'
import { usePhaseExpired } from '../hooks/usePhaseTimer'
import { useCallback, useMemo, useRef, useState } from 'react'
import { WaveClue } from './Arena'
import { liveAverageMarker, usesAverageGuessing } from '../lib/guessAverage'
import { buildGuesserDialMarkers } from '../lib/teamColors'
import SpectrumDial from './SpectrumDial'
import {
  lightningEligibleGuessers,
  isRoundGuesser,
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
}) {
  const [busy, setBusy] = useState(false)

  const me = players.find((p) => p.id === userId)
  const myTeam = me?.team
  const myClue = myTeam ? round.clues?.[myTeam] : ''
  const isCaptain = myTeam && round.captains?.[myTeam] === userId
  const teamLocked = myTeam ? lightningTeamLocked(round, myTeam) : true
  const teamSubs = myTeam ? round.teamGuessSubmissions?.[myTeam] ?? {} : {}
  const hasSubmitted = teamSubs[userId] != null
  const eligibleNow = isRoundGuesser(round, userId, myTeam)
  const expired = usePhaseExpired(round.phaseEndsAt)
  const canSubmit = !expired && eligibleNow && !teamLocked && !hasSubmitted

  // Scope both the pins and the averages before building the dial and its legend.
  const visibleGuessers = useMemo(() => {
    const eligible = lightningEligibleGuessers(players, round).filter(p =>
      !round.teamGuesses?.[p.team]?.missedClue && !round.teamGuesses?.[p.team]?.noGuess)
    return isCaptain ? eligible : eligible.filter(p => p.team === myTeam)
  }, [players, round, isCaptain, myTeam])

  const allTeamSubs = round.teamGuessSubmissions ?? {}

  const markers = useMemo(
    () =>
      buildGuesserDialMarkers(visibleGuessers, {
        roster: round.guessers,
        valueFor: (p) => {
          const teamSub = allTeamSubs[p.team]?.[p.id]
          return teamSub != null ? teamSub : dialValue(round, p.id)
        },
        canDragFor: (p) => p.id === userId && canSubmit,
      }).map(marker => ({ ...marker, confirmed: allTeamSubs[marker.team]?.[marker.id] != null })),
    [visibleGuessers, allTeamSubs, round, userId, canSubmit],
  )

  const averageMarkers = useMemo(() => {
    return ['a', 'b']
      .map((team) => {
        const teamEligible = visibleGuessers.filter((p) => p.team === team)
        if (!usesAverageGuessing(teamEligible.length)) return null
        const subs = round.teamGuessSubmissions?.[team] ?? {}
        const avg = liveAverageMarker(subs)
        if (!avg) return null
        return { id: `avg-${team}`, value: avg.value, team }
      })
      .filter(Boolean)
  }, [visibleGuessers, round.teamGuessSubmissions])

  const lastSentRef = useRef(null)

  const handleDialChange = useCallback(
    (value) => {
      if (lastSentRef.current === value) return
      lastSentRef.current = value
      setDial(code, userId, value, room).catch((err) => onError(err.message))
    },
    [code, userId, room, onError],
  )

  async function handleSubmit() {
    if (!canSubmit) return
    setBusy(true)
    try {
      await submitLightningGuess(code, userId, round.id, lastSentRef.current)
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const name = players.find(p => p.id === round.captains?.[myTeam])?.name ?? 'القائد'
  const missed = round.teamGuesses?.[myTeam]?.missedClue
  const hint = expired ? 'انتهى وقت التخمين' : missed ? 'انتهى وقت التلميح، بانتظار الفريق الآخر'
    : isCaptain ? 'تشاهد مؤشرات الفريقين'
    : !eligibleNow ? 'تشاهد فريقك الآن · ستشارك في الجولة التالية'
    : teamLocked ? 'تم تأكيد تخمين فريقك'
    : hasSubmitted ? 'تم تأكيد تخمينك، بانتظار زملائك'
    : 'اسحب مؤشرك ثم أكّد تخمينك'
  return (
    <div className="arena-play">
      <WaveClue team={myTeam} label={isCaptain ? 'تلميحك' : 'تلميح ' + name}>
        <h2>{myClue || 'بلا تلميح'}</h2>
      </WaveClue>
      <section className="arena-track">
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
      <p className="arena-hint" role="status">{hint}</p>
      {canSubmit && <div className="arena-foot">
        <button className="arena-action" onClick={handleSubmit} disabled={busy}>تأكيد التخمين</button>
      </div>}
    </div>
  )
}
