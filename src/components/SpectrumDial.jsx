import { motion, useMotionValue, useTransform } from 'framer-motion'
import { memo, useCallback, useEffect, useRef } from 'react'
import { AVERAGE_MARKER_LABEL, averageMarkerColorForTeam } from '../lib/guessAverage'
import { getGuesserMarkerColor } from '../lib/teamColors'
import { clampSpectrumValue } from '../lib/spectrumValue'
import { bandStyles } from '../lib/scoring'
import { ScoreLegend, SpectrumAxis, TargetBands } from './spectrumShared'

const SYNC_MS = 35

/** Shared hairpin marker proportions — dial + reveal */
const MARKER_WIDTH = 'w-[6px]'
const MARKER_TOP = 'top-3'
const CAP_CLASS = 'h-2 w-2 border'
const STEM_TOP = 'top-1.5'
const STEM_WIDTH = 'w-0.5'

function pointerToValue(clientX, trackEl) {
  const rect = trackEl.getBoundingClientRect()
  const fromRight = rect.right - clientX
  return clampSpectrumValue((fromRight / rect.width) * 100)
}

function HairpinStem({ pin, border }) {
  return (
    <div className="relative h-full w-full">
      <div
        className={`absolute left-1/2 top-0 -translate-x-1/2 rounded-t-full border-b-0 ${CAP_CLASS} ${border}`}
      />
      <div
        className={`absolute bottom-0 left-1/2 ${STEM_TOP} ${STEM_WIDTH} -translate-x-1/2 rounded-full ${pin}`}
      />
    </div>
  )
}

function DragHairpin({ motionValue, color }) {
  const pin = color?.pin ?? 'bg-violet-600'
  const border = color?.border ?? 'border-violet-600'
  const right = useTransform(motionValue, (v) => `${v}%`)
  return (
    <motion.div
      className={`absolute bottom-0 ${MARKER_TOP} ${MARKER_WIDTH} translate-x-1/2 will-change-[right]`}
      style={{ right }}
    >
      <HairpinStem pin={pin} border={border} />
    </motion.div>
  )
}

/** Team average pin — same thickness as player pins, label above. */
export function AverageHairpinMarker({ value, team = null, color: colorProp, animate = false }) {
  const color = colorProp ?? averageMarkerColorForTeam(team)
  const body = (
    <>
      <span
        className={`absolute bottom-full left-1/2 z-10 mb-0.5 -translate-x-1/2 whitespace-nowrap text-[10px] font-bold leading-none ${color.text}`}
      >
        {AVERAGE_MARKER_LABEL}
      </span>
      <HairpinStem pin={color.pin} border={color.border} />
    </>
  )

  if (animate) {
    return (
      <motion.div
        className={`absolute bottom-0 top-0 ${MARKER_WIDTH} translate-x-1/2`}
        initial={false}
        animate={{ right: `${value}%` }}
        transition={{ type: 'spring', stiffness: 480, damping: 34, mass: 0.55 }}
      >
        <div className={`absolute bottom-0 ${MARKER_TOP} w-full`}>{body}</div>
      </motion.div>
    )
  }

  return (
    <div
      className={`absolute bottom-0 top-0 ${MARKER_WIDTH} translate-x-1/2`}
      style={{ right: `${value}%` }}
    >
      <div className={`absolute bottom-0 ${MARKER_TOP} w-full`}>{body}</div>
    </div>
  )
}

/** Used on reveal screen — optional spring for one-shot placement. */
export function HairpinMarker({ value, color, animate = false }) {
  const pin = color?.pin ?? 'bg-violet-600'
  const border = color?.border ?? 'border-violet-600'

  if (animate) {
    return (
      <motion.div
        className={`absolute bottom-0 ${MARKER_TOP} ${MARKER_WIDTH} translate-x-1/2`}
        initial={false}
        animate={{ right: `${value}%` }}
        transition={{ type: 'spring', stiffness: 480, damping: 34, mass: 0.55 }}
      >
        <HairpinStem pin={pin} border={border} />
      </motion.div>
    )
  }

  return (
    <div
      className={`absolute bottom-0 ${MARKER_TOP} ${MARKER_WIDTH} translate-x-1/2`}
      style={{ right: `${value}%` }}
    >
      <HairpinStem pin={pin} border={border} />
    </div>
  )
}

/** Remote markers during guessing: short CSS slide — no spring. */
const RemoteHairpin = memo(function RemoteHairpin({ value, color }) {
  const pin = color?.pin ?? 'bg-violet-600'
  const border = color?.border ?? 'border-violet-600'
  return (
    <div
      className={`absolute bottom-0 ${MARKER_TOP} ${MARKER_WIDTH} translate-x-1/2 will-change-[right]`}
      style={{ right: `${value}%`, transition: 'right 70ms linear' }}
    >
      <HairpinStem pin={pin} border={border} />
    </div>
  )
})

/**
 * Multi-player spectrum with hairpin markers.
 * markers: [{ id, name, value, canDrag, team?, color? }]
 */
function SpectrumDial({
  left,
  right,
  targetCenter,
  showTarget,
  markers = [],
  averageMarkers = [],
  selfId,
  onDialChange,
}) {
  const trackRef = useRef(null)
  const draggingRef = useRef(false)
  const lastWriteRef = useRef(0)
  const pendingWriteRef = useRef(null)
  const writeFrameRef = useRef(null)
  const selfMarker = markers.find((m) => m.id === selfId)
  const canDrag = Boolean(selfMarker?.canDrag)
  const remoteValue = selfMarker?.value ?? 50

  const dragX = useMotionValue(remoteValue)

  const bands = showTarget && targetCenter != null ? bandStyles(targetCenter) : []

  useEffect(() => {
    if (!draggingRef.current) {
      dragX.set(remoteValue)
    }
  }, [remoteValue, dragX])

  const flushWrite = useCallback(() => {
    writeFrameRef.current = null
    const value = pendingWriteRef.current
    if (value == null) return
    const now = Date.now()
    if (now - lastWriteRef.current < SYNC_MS) return
    lastWriteRef.current = now
    pendingWriteRef.current = null
    onDialChange?.(value)
  }, [onDialChange])

  const scheduleWrite = useCallback(
    (value) => {
      pendingWriteRef.current = value
      if (writeFrameRef.current != null) return
      writeFrameRef.current = requestAnimationFrame(flushWrite)
    },
    [flushWrite],
  )

  useEffect(
    () => () => {
      if (writeFrameRef.current != null) {
        cancelAnimationFrame(writeFrameRef.current)
      }
    },
    [],
  )

  const applyPointer = (clientX, finalWrite = false) => {
    if (!canDrag || !trackRef.current) return
    const v = pointerToValue(clientX, trackRef.current)
    dragX.set(v)
    if (finalWrite) {
      pendingWriteRef.current = null
      lastWriteRef.current = Date.now()
      onDialChange?.(v)
    } else {
      scheduleWrite(v)
    }
  }

  const handlePointerDown = (e) => {
    if (!canDrag || !trackRef.current) return
    draggingRef.current = true
    trackRef.current.setPointerCapture(e.pointerId)
    applyPointer(e.clientX)
  }

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return
    applyPointer(e.clientX)
  }

  const handlePointerUp = (e) => {
    if (!draggingRef.current || !trackRef.current) return
    draggingRef.current = false
    trackRef.current.releasePointerCapture(e.pointerId)
    applyPointer(e.clientX, true)
  }

  function markerColor(m) {
    if (m.color) return m.color
    if (m.team === 'a' || m.team === 'b') return getGuesserMarkerColor(m.team, m.guesserIndex ?? 0)
    return getGuesserMarkerColor('a', 0)
  }

  return (
    <SpectrumAxis left={left} right={right}>
      <div
        ref={trackRef}
        className={`relative h-16 ${canDrag ? 'cursor-grab touch-none active:cursor-grabbing' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="absolute inset-x-0 bottom-0 top-4 overflow-hidden rounded-full bg-white shadow-inner ring-1 ring-inset ring-neutral-200">
          <TargetBands bands={bands} />
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 top-0">
          {markers.map((m) =>
            m.id === selfId && canDrag ? (
              <DragHairpin key={m.id} motionValue={dragX} color={markerColor(m)} />
            ) : (
              <RemoteHairpin key={m.id} value={m.value} color={markerColor(m)} />
            ),
          )}
          {averageMarkers.map((m) => (
            <AverageHairpinMarker key={m.id} value={m.value} team={m.team} />
          ))}
        </div>
      </div>

      {(markers.length > 0 || averageMarkers.length > 0) && (
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
          {markers.map((m) => {
            const c = markerColor(m)
            return (
              <span key={m.id} className={`text-sm font-semibold ${c.text}`}>
                {m.name}
                {m.id === selfId ? ' (أنت)' : ''}
              </span>
            )
          })}
          {averageMarkers.map((m) => {
            const c = averageMarkerColorForTeam(m.team)
            return (
              <span key={m.id} className={`text-sm font-semibold ${c.text}`}>
                {AVERAGE_MARKER_LABEL}
              </span>
            )
          })}
        </div>
      )}

      {showTarget && bands.length > 0 && <ScoreLegend />}
    </SpectrumAxis>
  )
}

export default memo(SpectrumDial)
