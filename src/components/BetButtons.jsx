/**
 * Shared bet-direction buttons used during betting and on the reveal screen.
 *
 * - direction 'left'  → arrow → , bets the target lies toward the RIGHT word
 * - direction 'right' → arrow ← , bets the target lies toward the LEFT word
 *
 * `chosen` highlights the locked direction. `interactive` enables clicking
 * (opposing team, before a bet is placed); everyone else sees the same buttons
 * dimmed and unclickable, with the chosen one lit up.
 */
function options(spectrum) {
  return [
    { direction: 'left', arrow: '→', label: `اتجاه «${spectrum.right}»` },
    { direction: 'right', arrow: '←', label: `اتجاه «${spectrum.left}»` },
  ]
}

export default function BetButtons({ spectrum, chosen = null, interactive = false, busy = false, onBet }) {
  const betChosen = chosen != null

  return (
    <div className="grid grid-cols-2 gap-3">
      {options(spectrum).map(({ direction, arrow, label }) => {
        const isChosen = chosen === direction
        const dimmed = !isChosen && (betChosen || !interactive)
        const clickable = interactive && !betChosen && !busy

        return (
          <button
            key={direction}
            type="button"
            disabled={!clickable}
            onClick={clickable ? () => onBet?.(direction) : undefined}
            className={[
              'flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border-2 px-3 py-4 transition',
              isChosen
                ? 'border-violet-500 bg-violet-100 text-violet-900 ring-2 ring-violet-300'
                : 'border-neutral-200 bg-white text-neutral-700',
              dimmed ? 'opacity-40' : '',
              clickable ? 'cursor-pointer active:scale-[0.98]' : 'cursor-default',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <span className="text-2xl">{arrow}</span>
            <span className="text-sm font-medium">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
