import { buildPlayerStatsRows } from '../lib/playerStats'
import { getTeamColors } from '../lib/teamColors'

export default function GameStatsTable({ room, players }) {
  const rows = buildPlayerStatsRows(players, room)
  if (rows.length === 0) return null

  const topPlayer = rows[0]

  return (
    <section className="end-stats overflow-hidden rounded-xl border border-neutral-200 bg-white">
      {topPlayer && (
        <div className="border-b border-violet-100 bg-gradient-to-b from-violet-50 to-white px-4 py-4 text-center">
          <p className="text-xs font-medium text-violet-600">أفضل لاعب</p>
          <p className="mt-1 text-lg font-bold text-violet-900">
            <span aria-hidden="true">🏆 </span>
            {topPlayer.name}
          </p>
        </div>
      )}
      <h2 className="border-b border-neutral-100 bg-neutral-50 px-4 py-3 text-center text-sm font-bold text-neutral-800">
        إحصائيات اللاعبين
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[280px] text-sm">
          <thead>
            <tr className="border-b border-neutral-100 text-xs text-neutral-500">
              <th className="px-4 py-2 text-right font-medium">اللاعب</th>
              <th className="px-3 py-2 text-center font-medium">نقاط التلميح</th>
              <th className="px-4 py-2 text-center font-medium">نقاط المواضع</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const color = getTeamColors(row.team)?.score ?? 'text-neutral-800'
              return (
                <tr key={row.id} className="border-b border-neutral-50 last:border-0">
                  <td className={`px-4 py-3 font-semibold ${color}`}>{row.name}</td>
                  <td className={`px-3 py-3 text-center tabular-nums font-bold ${color}`}>
                    {row.hintPoints}
                  </td>
                  <td className={`px-4 py-3 text-center tabular-nums font-bold ${color}`}>
                    {row.markerPoints}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="border-t border-neutral-100 px-4 py-2 text-center text-xs text-neutral-500">
        التلميح: نقاط فريقك عندما كنت قائداً · المواضع: مجموع دقة تخميناتك (كل موضع على حدة)
      </p>
    </section>
  )
}
