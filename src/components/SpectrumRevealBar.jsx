import { motion } from 'framer-motion'
import { averageMarkerColorForTeam } from '../lib/guessAverage'
import { assignGuesserMarkerColors, getGuesserMarkerColor } from '../lib/teamColors'
import { bandStyles } from '../lib/scoring'
import { AverageHairpinMarker, HairpinMarker } from './SpectrumDial'
import { ScoreLegend, SpectrumAxis, TargetBands } from './spectrumShared'

export function GuessMarker({ value, guesserId, color, team, animate = false }) {
  const pinColor =
    color ??
    (team === 'a' || team === 'b' ? getGuesserMarkerColor(team, 0) : getGuesserMarkerColor('a', 0))
  return <HairpinMarker value={value} color={pinColor} animate={animate} />
}

/** White bar with locked guess(es); optional animated target reveal. */
export default function SpectrumRevealBar({
  left,
  right,
  guess,
  guesserId,
  submissionMarkers = [],
  averageMarkers = [],
  activeTeam = null,
  markers,
  targetCenter,
  showTarget = false,
  animateTarget = false,
  guessAverageUsed = false,
  players = [],
}) {
  const bands = showTarget && targetCenter != null ? bandStyles(targetCenter) : []

  const fallbackSinglePin =
    !guessAverageUsed && guess != null && guesserId
      ? assignGuesserMarkerColors([
          {
            value: guess,
            guesserId,
            name: players.find((p) => p.id === guesserId)?.name ?? '—',
            team:
              players.find((p) => p.id === guesserId)?.team ??
              (activeTeam === 'a' || activeTeam === 'b' ? activeTeam : null),
          },
        ])
      : []

  const individualPins =
    submissionMarkers.length > 0
      ? submissionMarkers
      : markers?.length > 0
        ? markers.filter((m) => !m.averageUsed)
        : fallbackSinglePin

  const averagePins =
    averageMarkers.length > 0
      ? averageMarkers
      : guessAverageUsed && guess != null && (activeTeam === 'a' || activeTeam === 'b')
        ? [{ id: 'avg', team: activeTeam, value: guess }]
        : markers
            ?.filter((m) => m.averageUsed)
            .map((m, i) => ({
              id: m.guesserId ?? `avg-${i}`,
              team: m.team ?? null,
              value: m.value,
            })) ?? []

  const hasPins = individualPins.length > 0 || averagePins.length > 0

  const pinLayer = (
    <>
      {individualPins.map((m, i) => (
        <GuessMarker
          key={m.guesserId ?? i}
          value={m.value}
          guesserId={m.guesserId}
          color={m.color}
          team={m.team}
          animate={animateTarget}
        />
      ))}
      {averagePins.map((m) => (
        <AverageHairpinMarker
          key={m.id}
          value={m.value}
          team={m.team}
          animate={animateTarget}
        />
      ))}
    </>
  )

  return (
    <SpectrumAxis left={left} right={right}>
      <div className="relative h-16">
        <div className="absolute inset-x-0 bottom-0 top-4 overflow-hidden rounded-full bg-white shadow-inner ring-1 ring-inset ring-neutral-200">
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

        {hasPins &&
          (animateTarget ? (
            <motion.div
              className="pointer-events-none absolute inset-x-0 bottom-0 top-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              {pinLayer}
            </motion.div>
          ) : (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 top-0">{pinLayer}</div>
          ))}
      </div>

      {hasPins && (
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
          {individualPins.map((m, i) => {
            const c =
              m.color ??
              (m.team === 'a' || m.team === 'b'
                ? getGuesserMarkerColor(m.team, 0)
                : null)
            const label = m.name?.trim() || '—'
            return (
              <span
                key={m.guesserId ?? i}
                className={`text-sm font-semibold ${c?.text ?? 'text-neutral-700'}`}
              >
                {label}
              </span>
            )
          })}
          {averagePins.map((m) => {
            const c = averageMarkerColorForTeam(m.team)
            return (
              <span key={m.id} className={`text-sm font-semibold ${c.text}`}>
                متوسط
              </span>
            )
          })}
        </div>
      )}

      {showTarget && <ScoreLegend />}
    </SpectrumAxis>
  )
}
