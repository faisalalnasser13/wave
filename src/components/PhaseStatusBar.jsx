import { DEFAULT_THEME } from '../categoryThemes'
import { isLightningRound } from '../lightningRound'
import { useCountdown } from '../hooks/usePhaseTimer'
import { getPhaseStatus } from '../lib/phaseInfo'

export default function PhaseStatusBar({ round, room, players, userId, theme = DEFAULT_THEME }) {
  const lightning = isLightningRound(round)
  const status = getPhaseStatus(round, room, players, userId)
  const { remainingSec, expired } = useCountdown(
    status?.timerLabel ? round?.phaseEndsAt : null,
    status?.timerLabel ? round?.phaseReadyAt : null,
  )

  if (!status) return null

  const tone =
    status.tone === 'amber' ? theme.phaseAmber : theme.phaseViolet

  return (
    <section className={`sticky top-0 z-10 rounded-xl border px-4 py-3 shadow-sm ${tone}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 text-right">
          <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
            {status.phaseLabel}
          </p>
          <p className="mt-0.5 text-base font-bold leading-snug">{status.turnLabel}</p>
          <p className="mt-1 text-sm opacity-90">{status.instruction}</p>
        </div>

        {status.timerLabel && round?.phaseEndsAt != null && (
          <div className="shrink-0 text-center">
            <p className="text-[10px] font-medium opacity-75">{status.timerLabel}</p>
            <p
              className={`tabular-nums leading-none ${
                lightning && theme.timerLarge
                  ? theme.timerLarge
                  : 'text-3xl font-bold'
              } ${expired ? 'text-red-600' : ''}`}
            >
              {expired ? '0' : remainingSec}
            </p>
            {expired && (
              <p className="mt-0.5 text-[10px] font-semibold text-red-600">انتهى!</p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
