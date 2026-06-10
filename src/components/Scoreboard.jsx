import { getTeamColors } from '../lib/teamColors'

export default function Scoreboard({
  scores,
  targetScore,
  teamNames,
  large = false,
  cardClass = 'border-neutral-200 bg-white',
}) {
  const scoreClass = large ? 'text-4xl' : 'text-2xl'
  const labelA = teamNames?.a ?? 'الفريق أ'
  const labelB = teamNames?.b ?? 'الفريق ب'

  return (
    <section className={`rounded-xl border px-6 py-4 shadow-sm ${cardClass}`}>
      <p className="mb-3 text-center text-sm font-medium text-neutral-500">
        لوحة النتائج — أول فريق يصل {targetScore}
      </p>
      <div className="flex justify-center gap-12 sm:gap-16">
        <div className="text-center">
          <p className="text-sm text-neutral-500">{labelA}</p>
          <p className={`${scoreClass} font-bold ${getTeamColors('a').score}`}>{scores.a}</p>
        </div>
        <div className="text-center">
          <p className="text-sm text-neutral-500">{labelB}</p>
          <p className={`${scoreClass} font-bold ${getTeamColors('b').score}`}>{scores.b}</p>
        </div>
      </div>
    </section>
  )
}
