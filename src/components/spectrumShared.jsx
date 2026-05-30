/** Captain target zone: green → yellow → orange → red → orange → yellow → green (equal width). */
export const TARGET_BAND_COLORS = {
  1: 'bg-green-500/60',
  2: 'bg-yellow-400/65',
  3: 'bg-orange-500/70',
  4: 'bg-red-500/75',
}

export const SCORE_LEGEND = [
  { points: 1, color: 'bg-green-500', label: '1' },
  { points: 2, color: 'bg-yellow-400', label: '2' },
  { points: 3, color: 'bg-orange-500', label: '3' },
  { points: 4, color: 'bg-red-500', label: '4' },
  { points: 3, color: 'bg-orange-500', label: '3' },
  { points: 2, color: 'bg-yellow-400', label: '2' },
  { points: 1, color: 'bg-green-500', label: '1' },
]

export function TargetBands({ bands }) {
  if (!bands.length) return null
  return bands.map(({ index, points, right, width }) => (
    <div
      key={index}
      className={`absolute top-0 h-full ${TARGET_BAND_COLORS[points]}`}
      style={{ right, width }}
    />
  ))
}

export function ScoreLegend() {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-center text-xs text-neutral-500">النقاط (7 شرائح متساوية — الأحمر = 4)</p>
      <div className="flex h-3 overflow-hidden rounded-full">
        {SCORE_LEGEND.map(({ points, color }) => (
          <div key={points} className={`flex-1 ${color}`} title={`${points} نقاط`} />
        ))}
      </div>
      <div className="flex justify-between text-xs font-medium text-neutral-600">
        <span>1 — أطراف</span>
        <span>4 — مركز</span>
      </div>
    </div>
  )
}

export function SpectrumLabels({ left, right }) {
  return (
    <div className="flex justify-between gap-4 text-lg font-semibold">
      <span>{left}</span>
      <span>{left === right ? '' : right}</span>
    </div>
  )
}

/** White track shell — target bands render inside when captain view. */
export function SpectrumTrack({ bands, className = 'h-12', children }) {
  return (
    <div
      className={`relative overflow-hidden rounded-full border border-neutral-200 bg-white shadow-inner ${className}`}
    >
      <TargetBands bands={bands} />
      {children}
    </div>
  )
}
