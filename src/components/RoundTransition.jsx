import { useState } from 'react'
import { continueFromCaptains, getScores, getTargetScore, teamDisplay } from '../lib/game'
import { TeamCrest } from './TeamCrest'
import { WaveClue } from './Arena'

export function CaptainMatchup({ code, room, userId }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { round, players } = room
  const scores = getScores(room)
  const host = Object.values(players).find(player => player.isHost)

  async function proceed() {
    setBusy(true)
    setError('')
    try {
      await continueFromCaptains(code, userId, round.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function captain(team) {
    const id = round.captains[team]
    return (
      <section data-side={team}>
        <TeamCrest team={team} room={room} />
        <h3>{teamDisplay(team, room)}</h3>
        <strong><bdi>{players[id]?.name ?? '—'}</bdi></strong>
        {userId === id && <small>أنت القائد</small>}
      </section>
    )
  }

  return (
    <div className="arena-play">
      <WaveClue label={'هدف الفوز · ' + getTargetScore(room)}>
        <h2>قائدا الجولة</h2>
      </WaveClue>
      <div className="captain-duel">
        {captain('a')}
        <span>ضد</span>
        {captain('b')}
      </div>
      <div className="captain-score">
        <b data-side="a">{scores.a}</b> المجموع <b data-side="b">{scores.b}</b>
      </div>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <div className="arena-foot">
        {players[userId]?.isHost
          ? <button type="button" className="arena-action" disabled={busy} onClick={proceed}>
              {busy ? 'جاري البدء…' : 'متابعة'}
            </button>
          : <p className="arena-hint" role="status">بانتظار المضيف {host?.name} لبدء الجولة</p>}
      </div>
    </div>
  )
}

export function RoundEnd() {
  return (
    <div className="arena-play justify-center" role="status">
      <WaveClue label="النتيجة بعد لحظات">
        <h2>انتهت الجولة</h2>
      </WaveClue>
    </div>
  )
}
