import { canJoinGuessing } from '../lightningRound'
import { APP_NAME } from '../appName'
import { getTeamNames } from '../lib/teamNames'
import { TeamBadge } from './TeamCrest'
import TimerSettings from './TimerSettings'
import RoomInvite from './RoomInvite'
import './lobby.css'

function Player({ player, userId }) {
  return (
    <li>
      <bdi>{player.name}</bdi>
      {player.id === userId && <small>أنت</small>}
      {player.isHost && (
        <svg width="16" height="16" viewBox="0 0 20 18" role="img" aria-label="المضيف">
          <title>المضيف</title>
          <path fill="currentColor" d="M1 3L6 7 10 1 14 7 19 3 17 13H3ZM3 15H17V17H3Z" />
        </svg>
      )}
    </li>
  )
}

export default function LobbyBoard({
  code, room, me, players, timers, targetScore, busy, error, origin = window.location.origin,
  onPick, onShuffle, onSettings, onStart, children,
}) {
  const lobby = room.status === 'lobby'
  const playing = room.status === 'playing'
  const guessing = playing && room.round?.phase === 'guessing'
  const names = getTeamNames(room)
  const groups = {
    a: players.filter(p => p.team === 'a'),
    b: players.filter(p => p.team === 'b'),
  }
  const waiting = players.filter(p => !p.team)
  const canStart = !!me.team && groups.a.length > 0 && groups.b.length > 0
  const needsGuesser = groups.a.length < 2 || groups.b.length < 2
  const host = players.find(p => p.isHost)
  return (
    <main className="wave-lobby" dir="rtl">
      <div className="lobby-shell">
        {children}
        <header>
          <h1>
            <svg width="28" height="30" viewBox="0 0 30 30" fill="none" stroke="var(--wave-primary)"
              strokeWidth="3" strokeLinecap="round" aria-hidden="true">
              <path d="M2 13v4M8 8v14M14 3v24M20 9v12M26 12v6" />
            </svg>
            {APP_NAME}
          </h1>
          <span>اللاعبون ({players.length})</span>
        </header>
        <div className="lobby-code">
          <span>رمز الغرفة</span>
          <strong dir="ltr">{code}</strong>
          {(lobby || playing) && <RoomInvite code={code} origin={origin} />}
        </div>
        <h2>{playing ? 'اللعبة جارية · اختر فريقك للانضمام' : 'اختر فريقك'}</h2>
        {guessing && <p role="status">التخمين جارٍ · اختر فريقك</p>}
        <div className="lobby-teams">
          {['a', 'b'].map(team => {
            const mine = me.team === team
            const members = groups[team]
            const label = !guessing ? '+ انضمام' : canJoinGuessing(room.round, team)
              ? 'انضم وخمّن الآن' : 'انضم للجولة التالية'
            return (
              <section key={team} data-team={team} className={mine ? 'selected-team' : ''}
                aria-labelledby={'team-' + team}>
                <h3 id={'team-' + team}>
                  <TeamBadge team={team} room={room} />
                  <span>{members.length}</span>
                </h3>
                {members.length ? (
                  <ul>{members.map(player => <Player key={player.id} player={player} userId={me.id} />)}</ul>
                ) : <p>لا يوجد لاعبون بعد</p>}
                {(lobby || playing) && (
                  <button type="button" disabled={busy || mine} aria-pressed={mine}
                    aria-label={(mine ? 'فريقك ' : guessing ? label + ' · ' : 'انضم إلى ') + names[team]} onClick={() => onPick(team)}>
                    {mine ? '✓ فريقك' : label}
                  </button>
                )}
              </section>
            )
          })}
        </div>
        {waiting.length > 0 && (
          <section className="lobby-waiting">
            <h3>بدون فريق ({waiting.length})</h3>
            <ul>{waiting.map(player => <Player key={player.id} player={player} userId={me.id} />)}</ul>
          </section>
        )}
        {error && <p role="alert" className="text-red-800">{error}</p>}
        {lobby && (
          <div className="lobby-controls">
            {me.isHost && (
              <button type="button" className="shuffle-teams" onClick={onShuffle} disabled={busy || players.length < 2}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 4-2 5-3.5M14 9c1.5-2 3-3 5-3h2m-3-3 3 3-3 3"/>
                </svg>
                توزيع عشوائي للفرق
              </button>
            )}
            <TimerSettings timers={timers} targetScore={targetScore} readOnly={!me.isHost} onChange={onSettings} />
            {me.isHost ? (
              <div className="lobby-start">
                {!me.team ? <p>اختر فريقك قبل بدء اللعبة</p> : !canStart ? <p>يحتاج كل فريق لاعباً واحداً على الأقل</p> :
                  needsGuesser && <p>القائد لا يخمّن. أضف مخمّنًا لكل فريق ليتمكّن من تسجيل النقاط.</p>}
                <button type="button" onClick={onStart} disabled={busy || !canStart}>ابدأ اللعبة</button>
              </div>
            ) : <p role="status">بانتظار المضيف {host?.name} لبدء اللعبة</p>}
          </div>
        )}
      </div>
    </main>
  )
}
