import { getTeamColors } from '../lib/teamColors'

function PlayerNameList({ roster, colorClass, align }) {
  if (roster.length === 0) return null
  return (
    <ul
      className={`mb-1 flex flex-col gap-0.5 text-sm font-semibold leading-tight ${colorClass} ${
        align === 'end' ? 'items-end text-right' : 'items-start text-left'
      }`}
    >
      {roster.map((p) => (
        <li key={p.id}>{p.name}</li>
      ))}
    </ul>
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
  const rosterA = roster.filter((p) => p.team === 'a')
  const rosterB = roster.filter((p) => p.team === 'b')
  const colorA = getTeamColors('a').score
  const colorB = getTeamColors('b').score

  return (
    <section className={`rounded-xl border px-4 py-3 shadow-sm ${cardClass}`}>
      {/* LTR row: team A (names left of score) · center · team B (names right of score) */}
      <div
        dir="ltr"
        className="flex items-end justify-center gap-8 sm:gap-16"
      >
        <div className="flex min-w-0 flex-1 flex-col items-center">
          <p className="mb-1 text-xs font-medium opacity-60">{labelA}</p>
          <div className="flex items-end justify-end gap-2">
            <PlayerNameList roster={rosterA} colorClass={colorA} align="end" />
            <p className={`${scoreClass} shrink-0 font-black tabular-nums leading-none ${colorA}`}>
              {scores.a}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-center">
          <p className="mb-1 text-xs font-medium opacity-60">{labelB}</p>
          <div className="flex items-end justify-start gap-2">
            <p className={`${scoreClass} shrink-0 font-black tabular-nums leading-none ${colorB}`}>
              {scores.b}
            </p>
            <PlayerNameList roster={rosterB} colorClass={colorB} align="start" />
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-xs opacity-50">الفوز عند {targetScore}</p>
    </section>
  )
}
