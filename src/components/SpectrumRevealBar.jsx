import { motion } from 'framer-motion'
import { bandStyles } from '../lib/scoring'
import { ScoreLegend, SpectrumLabels, TargetBands } from './spectrumShared'

const MARKER_SIZE = 28

export function GuessMarker({ value, label }) {
  return (
    <div
      className="absolute top-1/2 z-20 flex -translate-y-1/2 flex-col items-center"
      style={{ right: `calc(${value}% - ${MARKER_SIZE / 2}px)` }}
    >
      {label && (
        <span className="mb-1 whitespace-nowrap text-xs font-semibold text-violet-700">{label}</span>
      )}
      <div
        className="rounded-full border-4 border-violet-600 bg-white shadow-md"
        style={{ width: MARKER_SIZE, height: MARKER_SIZE }}
      />
    </div>
  )
}

/** White bar with locked guess; optional animated target reveal. */
export default function SpectrumRevealBar({
  left,
  right,
  guess,
  targetCenter,
  showTarget = false,
  animateTarget = false,
}) {
  const bands = showTarget && targetCenter != null ? bandStyles(targetCenter) : []

  return (
    <div className="flex flex-col gap-3">
      <SpectrumLabels left={left} right={right} />

      <div className="relative h-14">
        <div className="absolute inset-0 overflow-hidden rounded-full border border-neutral-200 bg-white shadow-inner">
          {animateTarget ? (
            <motion.div
              className="absolute inset-0"
              initial={{ opacity: 0, scaleX: 0.3 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
              style={{ transformOrigin: `${100 - targetCenter}% center` }}
            >
              <TargetBands bands={bands} />
            </motion.div>
          ) : (
            <TargetBands bands={bands} />
          )}
        </div>

        {guess != null && <GuessMarker value={guess} label={showTarget ? null : 'التخمين'} />}
      </div>

      {showTarget && <ScoreLegend />}
    </div>
  )
}
