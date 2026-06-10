import { APP_NAME } from '../appName'
import GameStatsTable from './GameStatsTable'
import HostMenuBar from './HostMenuBar'
import { PageShell } from './ui'
import { getScores, getTargetScore, teamDisplay } from '../lib/game'
import { getTeamColors } from '../lib/teamColors'

function TeamScoreBlock({ team, room, score, isWinner, players }) {
  const colors = getTeamColors(team)
  const members = players.filter((p) => p.team === team)

  if (isWinner) {
    return (
      <div className="flex-1 rounded-2xl border-2 border-violet-200 bg-gradient-to-b from-violet-50 to-white px-6 py-8 text-center shadow-sm">
        <p className={`text-xl font-bold ${colors.teamLabel}`}>
          <span aria-hidden="true">🏆 </span>
          {teamDisplay(team, room)}
        </p>
        <p className={`mt-2 text-5xl font-extrabold tabular-nums ${colors.score}`}>{score}</p>
        {members.length > 0 && (
          <ul className="mt-5 space-y-2">
            {members.map((p) => (
              <li
                key={p.id}
                className={`text-base font-semibold ${colors.nameText}`}
              >
                <span aria-hidden="true">🥇 </span>
                {p.name ?? '—'}
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  return (
    <div className="flex shrink-0 flex-col justify-center px-4 py-6 text-center opacity-70">
      <p className="text-sm text-neutral-500">{teamDisplay(team, room)}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-neutral-400">{score}</p>
    </div>
  )
}

export default function WinnerScreen({ code, room, players = [], userId, isHost, onError }) {
  const scores = getScores(room)
  const targetScore = getTargetScore(room)
  const winner = room.winner
  const loser = winner === 'a' ? 'b' : winner === 'b' ? 'a' : null

  return (
    <PageShell title={APP_NAME} subtitle={`رمز الغرفة: ${code}`}>
      {isHost && (
        <HostMenuBar
          code={code}
          room={room}
          userId={userId}
          onError={onError}
          endLabel="لعبة جديدة"
          confirmMessage="العودة للردهة واختيار الفرق من جديد؟"
        />
      )}

      <section className="rounded-xl bg-gradient-to-b from-violet-100 to-violet-50 px-6 py-8 text-center">
        <p className="text-sm font-medium text-violet-700">انتهت اللعبة!</p>
        {winner ? (
          <p className="mt-3 text-2xl font-bold text-violet-900">
            فاز {teamDisplay(winner, room)}
          </p>
        ) : (
          <p className="mt-3 text-2xl font-bold text-violet-900">تعادل!</p>
        )}
        <p className="mt-2 text-sm text-neutral-600">
          أول فريق يصل إلى {targetScore} نقطة
        </p>
      </section>

      <div className="flex items-stretch justify-center gap-4 rounded-xl border border-neutral-200 bg-white px-4 py-4">
        {winner === 'b' && loser && (
          <TeamScoreBlock team={loser} room={room} score={scores[loser]} isWinner={false} players={players} />
        )}
        {winner ? (
          <TeamScoreBlock
            team={winner}
            room={room}
            score={scores[winner]}
            isWinner
            players={players}
          />
        ) : (
          <>
            <TeamScoreBlock team="a" room={room} score={scores.a} isWinner={false} players={players} />
            <TeamScoreBlock team="b" room={room} score={scores.b} isWinner={false} players={players} />
          </>
        )}
        {winner === 'a' && loser && (
          <TeamScoreBlock team={loser} room={room} score={scores[loser]} isWinner={false} players={players} />
        )}
      </div>

      <GameStatsTable room={room} players={players} />

      {!isHost && (
        <p className="text-center text-sm text-neutral-500">بانتظار المضيف للعودة للردهة…</p>
      )}
    </PageShell>
  )
}
