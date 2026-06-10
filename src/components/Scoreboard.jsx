import { getTeamColors } from '../lib/teamColors'

function TeamScoreColumn({ team, label, score, scoreClass, players = [] }) {
  const colors = getTeamColors(team)
  const roster = players.filter((p) => p.team === team)

  return (
    <div className="text-center">
      <p className="mb-1 text-xs font-medium opacity-60">{label}</p>
      <div className="flex items-end justify-center gap-2">
        <p className={`${scoreClass} font-black tabular-nums leading-none ${colors.score}`}>
          {score}
        </p>
        {roster.length > 0 && (
          <ul className={`mb-1 flex flex-col items-start gap-0.5 text-sm font-semibold leading-tight ${colors.score}`}>
            {roster.map((p) => (
              <li key={p.id}>{p.name}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default function Scoreboard({
  scores,
  targetScore,
  teamNames,
  players = null,
  large = false,
  cardClass = 'border-neutral-200 bg-white',
}) {
  const scoreClass = large ? 'text-6xl' : 'text-5xl'
  const labelA = teamNames?.a ?? 'أ'
  const labelB = teamNames?.b ?? 'ب'
  const roster = players ?? []

  return (
    <section className={`rounded-xl border px-4 py-3 shadow-sm ${cardClass}`}>
      <div className="flex items-end justify-center gap-10 sm:gap-20">
        <TeamScoreColumn
          team="a"
          label={labelA}
          score={scores.a}
          scoreClass={scoreClass}
          players={roster}
        />
        <TeamScoreColumn
          team="b"
          label={labelB}
          score={scores.b}
          scoreClass={scoreClass}
          players={roster}
        />
      </div>
      <p className="mt-2 text-center text-xs opacity-50">الفوز عند {targetScore}</p>
    </section>
  )
}
