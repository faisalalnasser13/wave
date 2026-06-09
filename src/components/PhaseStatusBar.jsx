import { useCountdown } from '../hooks/usePhaseTimer'
import { getPhaseStatus } from '../lib/phaseInfo'

const TONE_STYLES = {
  violet: 'border-violet-200 bg-violet-50 text-violet-900',
  amber: 'border-amber-200 bg-amber-50 text-amber-900',
}

export default function PhaseStatusBar({ round, room, players, userId }) {
  const status = getPhaseStatus(round, room, players, userId)
  const { remainingSec, expired } = useCountdown(
    status?.timerLabel ? round?.phaseEndsAt : null,
    status?.timerLabel ? round?.phaseReadyAt : null,
  )

  if (!status) return null

  const tone = TONE_STYLES[status.tone] ?? TONE_STYLES.violet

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
              className={`text-3xl font-bold tabular-nums leading-none ${
                expired ? 'text-red-600' : ''
              }`}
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
