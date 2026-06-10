import { motion } from 'framer-motion'
import { getPlayerColor } from '../lib/playerColors'
import { bandStyles } from '../lib/scoring'
import { AverageHairpinMarker, HairpinMarker } from './SpectrumDial'
import { ScoreLegend, SpectrumAxis, TargetBands } from './spectrumShared'

export function GuessMarker({ value, guesserId, animate = false, tall = false }) {
  const color = guesserId ? getPlayerColor(guesserId) : getPlayerColor('locked')
  return (
    <div className="pointer-events-none absolute inset-0">
      <HairpinMarker value={value} color={color} animate={animate} tall={tall} />
    </div>
  )
}

/** White bar with locked guess(es); optional animated target reveal. */
export default function SpectrumRevealBar({
  left,
  right,
  guess,
  guesserId,
  markers,
  targetCenter,
  showTarget = false,
  animateTarget = false,
  guessAverageUsed = false,
}) {
  const bands = showTarget && targetCenter != null ? bandStyles(targetCenter) : []
  const pinList =
    markers?.length > 0
      ? markers
      : guess != null
        ? [{ value: guess, guesserId }]
        : []
  const showAveragePin = guessAverageUsed && guess != null

  return (
    <SpectrumAxis left={left} right={right}>
      <div className="relative h-16">
        <div className="absolute inset-x-0 bottom-0 top-4 overflow-hidden rounded-full bg-white shadow-inner ring-1 ring-inset ring-neutral-200">
          {(pinList.length > 0 || showAveragePin) && (
            <motion.div
              className="absolute inset-0"
              initial={animateTarget ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              <div className="absolute inset-0">
                {showAveragePin && !markers?.length ? (
                  <AverageHairpinMarker value={guess} animate={animateTarget} />
                ) : (
                  pinList.map((m, i) =>
                    m.averageUsed ? (
                      <AverageHairpinMarker
                        key={m.guesserId ?? i}
                        value={m.value}
                        animate={animateTarget}
                      />
                    ) : (
                      <GuessMarker
                        key={m.guesserId ?? i}
                        value={m.value}
                        guesserId={m.guesserId}
                      />
                    ),
                  )
                )}
              </div>
            </motion.div>
          )}

          {showTarget &&
            (animateTarget ? (
              <motion.div
                className="absolute inset-0"
                initial={{ opacity: 0, scaleX: 0.15 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ delay: 0.45, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: `${100 - (targetCenter ?? 50)}% center` }}
              >
                <TargetBands bands={bands} />
              </motion.div>
            ) : (
              <TargetBands bands={bands} />
            ))}
        </div>

        {!animateTarget && showAveragePin && !markers?.length && (
          <div className="absolute inset-x-0 bottom-0 top-4">
            <AverageHairpinMarker value={guess} />
          </div>
        )}
        {!animateTarget &&
          !(showAveragePin && !markers?.length) &&
          pinList.map((m, i) => (
            <div key={m.guesserId ?? i} className="absolute inset-x-0 bottom-0 top-4">
              {m.averageUsed ? (
                <AverageHairpinMarker value={m.value} />
              ) : (
                <GuessMarker value={m.value} guesserId={m.guesserId} />
              )}
            </div>
          ))}
      </div>

      {showTarget && <ScoreLegend />}
    </SpectrumAxis>
  )
}
