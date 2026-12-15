import { lightningAverageMarkerValues, lightningSubmissionMarkers } from '../lib/guessAverage'
import { getTargetScore, nextCaptains, advanceFromReveal, teamDisplay } from '../lib/game'
import { getWinner } from '../lib/scoring'
import SpectrumRevealBar from './SpectrumRevealBar'
import { TeamBadge } from './TeamCrest'

export default function LightningRevealPhase({ code, room, round, userId, spectrum, players, onError, busy, setBusy }) {
  const goal = getTargetScore(room)
  const winner = getWinner(room.scores, goal)
  const tied = !winner && room.scores.a >= goal
  const captains = winner ? null : nextCaptains(room)
  const host = room.players?.[userId]?.isHost
  const teams = ['a', 'b']
  async function handleContinue() {
    setBusy(true)
    try {
      await advanceFromReveal(code, userId, round.id)
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="arena-play">
      <h2 className="arena-result">نتيجة الجولة</h2>
      <div className="result-board">
        <div className="result-columns" aria-live="polite">
          {teams.map(team => {
            const score = room.scores[team]
            return <section key={team} data-side={team}>
              <h3><TeamBadge team={team} room={room}/></h3>
              <strong dir="ltr">+{round.lightningPoints[team]}</strong>
              <div className="result-score" dir="ltr">{score} <small>/ {goal}</small></div>
              <div className="result-meter" aria-hidden="true">
                {Array.from({length: goal}, (_, i) => <i key={i} className={i < score ? 'filled' : ''}/>)}
              </div>
            </section>
          })}
        </div>
        <section className="arena-track result-track">
          <div className="result-columns result-hints">
            {teams.map(team => (
              <p key={team} data-side={team} className="result-clue" dir="auto">
                {round.clues?.[team] || 'بلا تلميح'}
              </p>
            ))}
          </div>
          <SpectrumRevealBar {...spectrum}
            submissionMarkers={lightningSubmissionMarkers(players, round)}
            averageMarkers={lightningAverageMarkerValues(round)}
            targetCenter={round.targetCenter} />
        </section>
      </div>
      {!winner && <>
        <h3 className="result-next">{tied ? 'قائدا الجولة الفاصلة' : 'قائدا الجولة القادمة'}</h3>
        {captains ? <div className="result-columns">
          {teams.map(team => <div className="result-name" data-side={team} key={team}>
            <svg viewBox="0 0 20 18" width="18" fill="currentColor" aria-label={teamDisplay(team, room)}>
              <path d="M1 3L6 7 10 1 14 7 19 3 17 13H3ZM3 15H17V17H3Z"/>
            </svg>
            <bdi>{room.players[captains[team]].name}</bdi>
          </div>)}
        </div> : <p role="status">بانتظار اكتمال الفريقين</p>}
      </>}
      <div className="arena-foot">
        {host ? <button className="arena-action" onClick={handleContinue} disabled={busy || (!winner && !captains)}>
          {busy ? 'بانتظار المتابعة…' : winner ? 'النتيجة النهائية' : tied ? 'ابدأ الجولة الفاصلة' : 'ابدأ الجولة التالية'}
        </button> : <p className="arena-hint" role="status">بانتظار المضيف</p>}
      </div>
    </div>
  )
}
