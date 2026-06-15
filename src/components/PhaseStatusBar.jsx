import { DEFAULT_THEME } from '../categoryThemes'
import { useCountdown } from '../hooks/usePhaseTimer'
import { getPhaseStatus } from '../lib/phaseInfo'

const TIMER_BASE = 'text-6xl font-black tabular-nums sm:text-7xl'
const TIMER_URGENT = 'text-7xl font-black tabular-nums text-red-600 sm:text-8xl'

export default function PhaseStatusBar({ round, room, players, userId, theme = DEFAULT_THEME }) {
  const status = getPhaseStatus(round, room, players, userId)
  const { remainingSec, expired } = useCountdown(
    status?.hasTimer ? round?.phaseEndsAt : null,
    status?.hasTimer ? round?.phaseReadyAt : null,
  )

  if (!status) return null

  const tone =
    status.tone === 'amber' ? theme.phaseAmber : theme.phaseViolet
  const isUrgent = !expired && remainingSec <= 5
  const timerClass = isUrgent
    ? TIMER_URGENT
    : (theme.timerLarge || TIMER_BASE)

  return (
    <section className={`sticky top-0 z-10 rounded-xl border px-4 py-4 shadow-sm ${tone}`}>
      <div className="flex items-center justify-between gap-4">
        {status.duelMatchup ? (
          <div className="min-w-0 flex-1 flex flex-col items-center gap-0.5 text-center text-xl font-bold leading-tight sm:text-2xl">
            <p>{status.duelMatchup.top}</p>
            <p className="text-base font-semibold opacity-70 sm:text-lg">ضد</p>
            <p>{status.duelMatchup.bottom}</p>
          </div>
        ) : (
          <p className="min-w-0 flex-1 text-right text-xl font-bold leading-tight sm:text-2xl">
            {status.headline}
          </p>
        )}

        {status.hasTimer && round?.phaseEndsAt != null && (
          <p
            className={`shrink-0 leading-none transition-[font-size,color] duration-200 ${timerClass} ${
              expired ? '!text-red-600' : ''
            }`}
          >
            {expired ? '0' : remainingSec}
          </p>
        )}
      </div>
    </section>
  )
}
