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

  // Captains watch the opposition. Guessers and spectators see their own team.
  const opponent = myTeam === 'a' ? 'b' : 'a'
  const visibleTeam = isCaptain ? opponent : myTeam
  const visibleGuessers = useMemo(() => {
    const result = round.teamGuesses?.[visibleTeam]
    if (result?.missedClue || result?.noGuess) return []
    return lightningEligibleGuessers(players, round).filter(p => p.team === visibleTeam)
  }, [players, round, visibleTeam])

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
    if (!usesAverageGuessing(visibleGuessers.length)) return []
    const avg = liveAverageMarker(round.teamGuessSubmissions?.[visibleTeam])
    return avg ? [{ id: `avg-${visibleTeam}`, value: avg.value, team: visibleTeam }] : []
  }, [visibleGuessers.length, visibleTeam, round.teamGuessSubmissions])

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
    : isCaptain ? (visibleGuessers.length ? null : 'لا توجد تخمينات للفريق المنافس')
    : !eligibleNow ? 'تشاهد فريقك الآن · ستشارك في الجولة التالية'
    : teamLocked ? 'تم تأكيد تخمين فريقك'
    : hasSubmitted ? 'تم تأكيد تخمينك، بانتظار زملائك'
    : 'اسحب مؤشرك ثم أكّد تخمينك'
  return (
    <div className="arena-play">
      {isCaptain ? (
        <div className="captain-hints">
          {['a', 'b'].map(team => (
            <WaveClue key={team} team={team} label={team === myTeam ? 'تلميحك' : 'تلميح المنافس'}>
              <h2 dir="auto">{round.clues?.[team] || 'بلا تلميح'}</h2>
            </WaveClue>
          ))}
        </div>
      ) : (
        <WaveClue team={myTeam} label={'تلميح ' + name}>
          <h2>{myClue || 'بلا تلميح'}</h2>
        </WaveClue>
      )}
      <section className="arena-track">
        {isCaptain && markers.length > 0 && (
          <p className="opponent-note">تشاهد تخمينات الفريق المنافس</p>
        )}
        <SpectrumDial
          left={spectrum.left}
          right={spectrum.right}
          targetCenter={round.targetCenter}
          showTarget={isCaptain}
          labelOpponents={isCaptain}
          markers={markers}
          averageMarkers={averageMarkers}
          selfId={userId}
          onDialChange={handleDialChange}
        />
      </section>
      {hint && <p className="arena-hint" role="status">{hint}</p>}
      {canSubmit && <div className="arena-foot">
        <button className="arena-action" onClick={handleSubmit} disabled={busy}>تأكيد التخمين</button>
      </div>}
    </div>
  )
}
