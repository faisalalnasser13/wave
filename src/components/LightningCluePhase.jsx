import { useCountdown, usePhaseExpired } from '../hooks/usePhaseTimer'
import { useState } from 'react'
import { skipDeadline } from '../lib/timers'
import { lightningCluesReady } from '../lightningRound'
import { isLightningCaptain, teamDisplay, voteToSkip } from '../lib/game'
import { WaveClue } from './Arena'
import SpectrumBar from './SpectrumBar'

function SkipVote({ code, round, userId, busy }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const deadline = skipDeadline(round)
  const { started, remainingSec } = useCountdown(deadline, round.phaseReadyAt)
  if (!started || !remainingSec || lightningCluesReady(round)) return null
  const voted = round.skipVoter === userId
  const otherVoted = !voted && isLightningCaptain(round, round.skipVoter)

  async function vote() {
    if (busy || pending || voted) return
    setPending(true)
    setError('')
    try {
      await voteToSkip(code, userId, round.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  return <div className="skip-vote">
    <button type="button" onClick={vote} disabled={busy || pending || voted}
      aria-pressed={voted} data-requested={otherVoted}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
        <path d="M16 3 6 10l10 7zM3 3h2v14H3z"/>
      </svg>
      <span>{voted ? 'طلبت التخطي' : otherVoted ? 'وافق على التخطي' : 'تخطّي الكلمات'}</span>
      <bdi dir="ltr">{voted || otherVoted ? '1/2' : '0/2'}</bdi>
      <time dir="ltr">{'0:' + String(remainingSec).padStart(2,'0')}</time>
    </button>
    {otherVoted && <small role="status">طلب القائد الآخر تخطّي الكلمات</small>}
    {error && <p role="alert" className="text-red-800">{error}</p>}
  </div>
}

export default function LightningCluePhase({ code, round, room, spectrum, players, userId, onSubmit, busy }) {
  const [clue, setClue] = useState('')
  const team = players.find(p => p.id === userId)?.team
  const captain = isLightningCaptain(round, userId)
  const expired = usePhaseExpired(round.phaseEndsAt)
  const canWrite = !expired && captain && !round.clueFinished?.[team]
  const submitted = round.clues?.[team]
  const name = players.find(p => p.id === round.captains?.[team])?.name
  return (
    <form className="arena-play" onSubmit={e => {
      e.preventDefault()
      if (canWrite && clue.trim() && !busy) onSubmit(clue)
    }}>
      <WaveClue team={team} label={captain ? 'أنت قائد ' + teamDisplay(team, room) : 'تلميح ' + name}>
        {canWrite ? <input aria-label="تلميحك" value={clue} onChange={e => setClue(e.target.value)}
          placeholder="اكتب تلميحك" maxLength={40} autoComplete="off" />
          : <h2>{submitted || 'بانتظار التلميح…'}</h2>}
      </WaveClue>
      <section className="arena-track">
        <SpectrumBar {...spectrum} targetCenter={round.targetCenter} showTarget={captain} />
      </section>
      {captain && <SkipVote code={code} round={round} userId={userId} busy={busy}/>}
      <p className="arena-hint">{submitted ? 'بانتظار القائد الآخر' : captain
        ? 'الهدف ظاهر للقائدين فقط' : 'كل فريق يكسب نقاطه حسب دقة تخمينه'}</p>
      {canWrite && <div className="arena-foot"><button className="arena-action" disabled={busy || !clue.trim()}>
        إرسال التلميح
      </button></div>}
    </form>
  )
}
