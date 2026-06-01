import { TARGET_SEGMENT_POINTS } from '../lib/scoring'

/** Captain target zone: green → yellow → orange → red → orange → yellow → green (equal width). */
export const TARGET_BAND_COLORS = {
  1: 'bg-green-500/60',
  2: 'bg-yellow-400/65',
  3: 'bg-orange-500/70',
  4: 'bg-red-500/75',
}

export const TARGET_BAND_SOLID = {
  1: 'bg-green-500',
  2: 'bg-yellow-400',
  3: 'bg-orange-500',
  4: 'bg-red-500',
}

/** Seven equal discrete stripes — always LTR (left word → right word). */
export function DiscreteSegmentStrip({ className = 'h-4', showNumbers = false, opaque = false }) {
  const palette = opaque ? TARGET_BAND_SOLID : TARGET_BAND_COLORS
  return (
    <div dir="ltr" className={`flex overflow-hidden rounded-full ${className}`}>
      {TARGET_SEGMENT_POINTS.map((points, index) => (
        <div
          key={index}
          className={`flex min-w-0 flex-1 items-center justify-center ${palette[points]}`}
        >
          {showNumbers && (
            <span className="text-[11px] font-bold leading-none text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]">
              {points}
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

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
  return <DiscreteSegmentStrip opaque showNumbers className="h-5" />
}

export function SpectrumLabels({ left, right }) {
  return (
    <div className="flex justify-between gap-4 text-lg font-semibold">
      <span>{left}</span>
      <span>{left === right ? '' : right}</span>
    </div>
  )
}

/** LTR axis: 0 = left word, 100 = right word (matches dial math). */
export function SpectrumAxis({ left, right, className = 'flex flex-col gap-3', children }) {
  return (
    <div dir="ltr" className={className}>
      <SpectrumLabels left={left} right={right} />
      {children}
    </div>
  )
}

/** White track shell — target bands render inside when captain view. */
export function SpectrumTrack({ bands, className = 'h-12', children }) {
  return (
    <div
      className={`relative overflow-hidden rounded-full bg-white shadow-inner ring-1 ring-inset ring-neutral-200 ${className}`}
    >
      <TargetBands bands={bands} />
      {children}
    </div>
  )
}
