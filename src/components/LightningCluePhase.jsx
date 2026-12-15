import { usePhaseExpired } from '../hooks/usePhaseTimer'
import { useState } from 'react'
import { isLightningCaptain, teamDisplay } from '../lib/game'
import { WaveClue } from './Arena'
import SpectrumBar from './SpectrumBar'

export default function LightningCluePhase({ round, room, spectrum, players, userId, onSubmit, busy }) {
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
      <p className="arena-hint">{submitted ? 'بانتظار القائد الآخر' : captain
        ? 'الهدف ظاهر للقائدين فقط' : 'كل فريق يكسب نقاطه حسب دقة تخمينه'}</p>
      {canWrite && <div className="arena-foot"><button className="arena-action" disabled={busy || !clue.trim()}>
        إرسال التلميح
      </button></div>}
    </form>
  )
}
