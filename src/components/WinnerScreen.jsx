import GameStatsTable from './GameStatsTable'
import HostMenuBar from './HostMenuBar'
import { PageShell } from './ui'
import { getScores, getTargetScore, teamDisplay } from '../lib/game'
import { getTeamColors } from '../lib/teamColors'

export default function WinnerScreen({ code, room, players = [], userId, isHost, onError }) {
  const scores = getScores(room)
  const targetScore = getTargetScore(room)
  const winner = room.winner

  return (
    <PageShell title="موجة" subtitle={`رمز الغرفة: ${code}`}>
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

      <section className="rounded-xl bg-gradient-to-b from-violet-100 to-violet-50 px-6 py-10 text-center">
        <p className="text-sm font-medium text-violet-700">انتهت اللعبة!</p>
        <p className="mt-3 text-3xl font-bold text-violet-900">فاز {teamDisplay(winner, room)}</p>
        <p className="mt-2 text-sm text-neutral-600">
          أول فريق يصل إلى {targetScore} نقطة
        </p>
      </section>

      <div className="flex justify-center gap-10 rounded-xl border border-neutral-200 bg-white px-6 py-6">
        <div className="text-center">
          <p className="text-sm text-neutral-500">{teamDisplay('a', room)}</p>
          <p
            className={`text-3xl font-bold ${winner === 'a' ? getTeamColors('a').score : 'text-neutral-400'}`}
          >
            {scores.a}
          </p>
        </div>
        <div className="text-center">
          <p className="text-sm text-neutral-500">{teamDisplay('b', room)}</p>
          <p
            className={`text-3xl font-bold ${winner === 'b' ? getTeamColors('b').score : 'text-neutral-400'}`}
          >
            {scores.b}
          </p>
        </div>
      </div>

      <GameStatsTable room={room} players={players} />

      {!isHost && (
        <p className="text-center text-sm text-neutral-500">بانتظار المضيف للعودة للردهة…</p>
      )}
    </PageShell>
  )
}
