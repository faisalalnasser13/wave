import { getTeamColors } from '../lib/teamColors'

export default function Scoreboard({
  scores,
  targetScore,
  teamNames,
  large = false,
  cardClass = 'border-neutral-200 bg-white',
}) {
  const scoreClass = large ? 'text-6xl' : 'text-5xl'
  const labelA = teamNames?.a ?? 'أ'
  const labelB = teamNames?.b ?? 'ب'

  return (
    <section className={`rounded-xl border px-4 py-3 shadow-sm ${cardClass}`}>
      <div className="flex items-end justify-center gap-10 sm:gap-20">
        <div className="text-center">
          <p className="mb-1 text-xs font-medium opacity-60">{labelA}</p>
          <p className={`${scoreClass} font-black tabular-nums leading-none ${getTeamColors('a').score}`}>
            {scores.a}
          </p>
        </div>
        <div className="text-center">
          <p className="mb-1 text-xs font-medium opacity-60">{labelB}</p>
          <p className={`${scoreClass} font-black tabular-nums leading-none ${getTeamColors('b').score}`}>
            {scores.b}
          </p>
        </div>
      </div>
      <p className="mt-2 text-center text-xs opacity-50">الفوز عند {targetScore}</p>
    </section>
  )
}
