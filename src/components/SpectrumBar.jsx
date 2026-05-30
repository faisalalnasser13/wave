import { bandStyles } from '../lib/scoring'

const BAND_COLORS = {
  1: 'bg-violet-200/70',
  2: 'bg-violet-300/75',
  3: 'bg-violet-400/80',
  4: 'bg-violet-500/85',
}

export default function SpectrumBar({ left, right, targetCenter, showTarget }) {
  const bands = showTarget && targetCenter != null ? bandStyles(targetCenter) : []

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between gap-4 text-lg font-semibold">
        <span className="text-right">{left}</span>
        <span className="text-left">{left === right ? '' : right}</span>
      </div>

      <div className="relative h-10 overflow-hidden rounded-full bg-neutral-200">
        {bands.map(({ points, right: bandRight, width }) => (
          <div
            key={points}
            className={`absolute top-0 h-full ${BAND_COLORS[points]}`}
            style={{ right: bandRight, width }}
          />
        ))}
        <div className="absolute inset-y-0 right-0 w-px bg-neutral-400/60" />
        <div className="absolute inset-y-0 left-0 w-px bg-neutral-400/60" />
      </div>
    </div>
  )
}
