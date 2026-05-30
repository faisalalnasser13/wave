import { bandStyles } from '../lib/scoring'

/** Dial gradient: green edges → yellow → orange → red center (mirrored). */
const DIAL_GRADIENT =
  'linear-gradient(to left, #22c55e 0%, #84cc16 12%, #eab308 28%, #f97316 42%, #ef4444 50%, #f97316 58%, #eab308 72%, #84cc16 88%, #22c55e 100%)'

const BAND_OVERLAY = {
  1: 'bg-green-500/35',
  2: 'bg-yellow-400/40',
  3: 'bg-orange-500/45',
  4: 'bg-red-500/50',
}

const LEGEND = [
  { points: 4, color: 'bg-red-500', label: '4' },
  { points: 3, color: 'bg-orange-500', label: '3' },
  { points: 2, color: 'bg-yellow-400', label: '2' },
  { points: 1, color: 'bg-green-500', label: '1' },
]

export default function SpectrumBar({ left, right, targetCenter, showTarget }) {
  const bands = showTarget && targetCenter != null ? bandStyles(targetCenter) : []

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-between gap-4 text-lg font-semibold">
        <span>{left}</span>
        <span>{left === right ? '' : right}</span>
      </div>

      <div className="relative h-12 overflow-hidden rounded-full shadow-inner">
        <div className="absolute inset-0" style={{ background: DIAL_GRADIENT }} />
        {bands.map(({ points, right: bandRight, width }) => (
          <div
            key={points}
            className={`absolute top-0 h-full border-x border-white/30 ${BAND_OVERLAY[points]}`}
            style={{ right: bandRight, width }}
          />
        ))}
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-center text-xs text-neutral-500">النقاط (الأحمر = 4 في المركز)</p>
        <div className="flex h-3 overflow-hidden rounded-full">
          {LEGEND.map(({ points, color }) => (
            <div
              key={points}
              className={`flex-1 ${color}`}
              title={`${points} نقاط`}
            />
          ))}
        </div>
        <div className="flex justify-between text-xs font-medium text-neutral-600">
          <span>1 — أطراف</span>
          <span>4 — مركز</span>
        </div>
      </div>
    </div>
  )
}
