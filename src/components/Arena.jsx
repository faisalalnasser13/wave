import { useId } from 'react'
import { APP_NAME } from '../appName'
import { getScores, getTargetScore, teamDisplay } from '../lib/game'
import { countdownWarning } from '../lib/timers'
import { useCountdown } from '../hooks/usePhaseTimer'
import HostMenuBar from './HostMenuBar'
import { TeamCrest } from './TeamCrest'
import './arena.css'

export function Arena({ code, round, room, userId, onError, children }) {
  return (
    <main className="arena" dir="rtl">
      <div className="arena-shell">
        <header className="arena-top">
          <h1><svg width="27" height="30" viewBox="0 0 30 30" fill="none" stroke="var(--wave-primary)"
            strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M2 13v4M8 8v14M14 3v24M20 9v12M26 12v6" />
          </svg>{APP_NAME}</h1>
          <span>{round ? (round.isDecider ? 'جولة فاصلة' : 'الجولة ' + round.roundSeq) : 'نهاية اللعبة'}</span>
          <div className="arena-room"><bdi dir="ltr">{code}</bdi>
            {room.players?.[userId]?.isHost && <HostMenuBar code={code} room={room} userId={userId}
              onError={onError} endLabel={round ? 'إنهاء اللعبة' : 'لعبة جديدة'} />}
          </div>
        </header>
        {children}
      </div>
    </main>
  )
}

function Clock({ round }) {
  const { remainingSec, remainingMs, started } = useCountdown(round.phaseEndsAt, round.phaseReadyAt)
  const pulse = countdownWarning(round.phase, remainingMs, started)
  const orange = started && remainingMs > 11000 && remainingMs <= 15000
  const clockColor = pulse ? '#bd2035' : orange ? '#c45800' : 'var(--wave-primary)'
  const duration = Math.max(1, round.phaseEndsAt - round.phaseReadyAt)
  const progress = Math.min(100, remainingMs / duration * 100)
  return (
    <>
      <div className="arena-clock" role="timer"
        data-warning={pulse ? (pulse.clockSolid ? 'solid' : 'ring') : undefined} style={{ '--progress': progress + '%',
        '--clock': clockColor }}>
        <b dir="ltr">{Math.floor(remainingSec / 60)}:{String(remainingSec % 60).padStart(2, '0')}</b>
        <small>{round.phase === 'clue' ? 'التلميح' : 'التخمين'}</small>
      </div>
      {pulse !== null && <div className="arena-alert" aria-hidden="true" style={{ '--pulse': pulse.screen }} />}
    </>
  )
}

export function MatchHeader({ room, round, userId }) {
  const scores = getScores(room)
  function side(team) {
    const captain = round.captains?.[team]
    return <section data-side={team}>
      <div className="arena-points"><TeamCrest team={team} room={room}/><strong>{scores[team]}</strong></div>
      <b>{teamDisplay(team, room)}</b>
      <div className="arena-captain">
        <svg viewBox="0 0 20 18" width="15" fill="currentColor" aria-label="القائد">
          <path d="M1 3L6 7 10 1 14 7 19 3 17 13H3ZM3 15H17V17H3Z"/>
        </svg>
        <span>{room.players?.[captain]?.name ?? '—'}{captain === userId ? ' (أنت)' : ''}</span>
        {round.phase === 'clue' && round.clueFinished?.[team] && <span className="ready">✓</span>}
      </div>
    </section>
  }
  return <div className="arena-score">
    {side('a')}
    <div><Clock round={round}/><small>الهدف {getTargetScore(room)}</small></div>
    {side('b')}
  </div>
}

export function WaveClue({ label, children, team }) {
  const id = useId()
  return <div className="arena-hero" data-side={team}>
    <svg className="arena-waves" aria-hidden="true" viewBox="0 0 410 160" preserveAspectRatio="none">
      <defs><linearGradient id={id}>
        <stop stopColor="#b55ddf"/><stop offset=".46" stopColor="#a074ff"/><stop offset="1" stopColor="#8740cf"/>
      </linearGradient></defs>
      <g fill="none" stroke={`url(#${id})`}>
        {Array.from({length: 12}, (_, n) => n * 2).map(i => <path key={i} opacity={.22+.54*i/23}
          d={`M-12 ${24+i*4} C48 ${20+i*6} 70 ${163-i*6} 140 ${86+i*1.3} S229 ${18+i*6} 293 ${84-i*1.4} S359 ${149-i*6} 425 ${40+i*3.8}`} />)}
      </g>
    </svg>
    <span>{label}</span>
    {children}
  </div>
}

export function Totals({ room, round }) {
  const scores = getScores(room)
  return <div className="arena-totals" aria-live="polite">
    {['a', 'b'].map(team => {
      const gain = round?.lightningPoints?.[team] ?? 0
      return <section key={team} data-side={team} className={gain || room.winner === team ? 'earned' : ''}>
        <h3><TeamCrest team={team} room={room}/>{teamDisplay(team, room)}</h3>
        <small>المجموع</small>
        <strong>{scores[team]}</strong>
        {round && <>
          <div className="arena-gain">هذه الجولة <bdi dir="ltr">+{gain}</bdi></div>
          <p>{round.clues?.[team] || 'بلا تلميح'}</p>
          <small>{round.teamGuesses?.[team]?.value == null ? 'بلا تخمين' :
            (round.teamGuesses[team].averageUsed ? 'متوسط التخمين ' : 'التخمين ') + round.teamGuesses[team].value}</small>
        </>}
      </section>
    })}
  </div>
}
