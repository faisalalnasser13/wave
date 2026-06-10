import { DEFAULT_THEME } from '../categoryThemes'
import { isLightningRound } from '../lightningRound'
import { useCountdown } from '../hooks/usePhaseTimer'
import { getPhaseStatus } from '../lib/phaseInfo'

export default function PhaseStatusBar({ round, room, players, userId, theme = DEFAULT_THEME }) {
  const status = getPhaseStatus(round, room, players, userId)
  const { remainingSec, expired } = useCountdown(
    status?.hasTimer ? round?.phaseEndsAt : null,
    status?.hasTimer ? round?.phaseReadyAt : null,
  )

  if (!status) return null

  const tone =
    status.tone === 'amber' ? theme.phaseAmber : theme.phaseViolet
  const lightning = isLightningRound(round)
  const timerClass =
    lightning && theme.timerLarge
      ? theme.timerLarge
      : 'text-5xl font-black tabular-nums sm:text-6xl'

  return (
    <section className={`sticky top-0 z-10 rounded-xl border px-4 py-4 shadow-sm ${tone}`}>
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0 flex-1 text-right text-xl font-bold leading-tight sm:text-2xl">
          {status.headline}
        </p>

        {status.hasTimer && round?.phaseEndsAt != null && (
          <p
            className={`shrink-0 leading-none ${timerClass} ${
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
