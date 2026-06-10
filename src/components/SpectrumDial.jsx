import { motion, useMotionValue, useTransform } from 'framer-motion'
import { memo, useCallback, useEffect, useRef } from 'react'
import { AVERAGE_MARKER_COLOR } from '../lib/guessAverage'
import { getPlayerColor } from '../lib/playerColors'
import { bandStyles } from '../lib/scoring'
import { ScoreLegend, SpectrumAxis, TargetBands } from './spectrumShared'

const SYNC_MS = 35

function pointerToValue(clientX, trackEl) {
  const rect = trackEl.getBoundingClientRect()
  const fromRight = rect.right - clientX
  return Math.max(0, Math.min(100, Math.round((fromRight / rect.width) * 100)))
}

function HairpinStem({ pin, border, tall = false }) {
  return (
    <div className="relative h-full w-full">
      <div
        className={`absolute left-1/2 top-0 -translate-x-1/2 rounded-t-full border-2 border-b-0 ${border} ${
          tall ? 'h-3.5 w-3.5' : 'h-2.5 w-2.5'
        }`}
      />
      <div
        className={`absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full ${pin} ${
          tall ? 'top-0 w-1.5' : 'top-2 w-1'
        }`}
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
      className="absolute bottom-0 top-0 w-[10px] translate-x-1/2 will-change-[right]"
      style={{ right }}
    >
      <HairpinStem pin={pin} border={border} />
    </motion.div>
  )
}

/** Taller pin for averaged multi-guesser position. */
export function AverageHairpinMarker({ value, animate = false }) {
  const color = AVERAGE_MARKER_COLOR
  if (animate) {
    return (
      <motion.div
        className="absolute bottom-0 top-0 w-[12px] translate-x-1/2"
        initial={false}
        animate={{ right: `${value}%` }}
        transition={{ type: 'spring', stiffness: 480, damping: 34, mass: 0.55 }}
      >
        <HairpinStem pin={color.pin} border={color.border} tall />
      </motion.div>
    )
  }
  return (
    <div
      className="absolute bottom-0 top-0 w-[12px] translate-x-1/2"
      style={{ right: `${value}%` }}
    >
      <HairpinStem pin={color.pin} border={color.border} tall />
    </div>
  )
}

/** Used on reveal screen — optional spring for one-shot placement. */
export function HairpinMarker({ value, color, animate = false, tall = false }) {
  const pin = color?.pin ?? 'bg-violet-600'
  const border = color?.border ?? 'border-violet-600'

  if (animate) {
    return (
      <motion.div
        className="absolute bottom-0 top-0 w-[10px] translate-x-1/2"
        initial={false}
        animate={{ right: `${value}%` }}
        transition={{ type: 'spring', stiffness: 480, damping: 34, mass: 0.55 }}
      >
        <HairpinStem pin={pin} border={border} tall={tall} />
      </motion.div>
    )
  }

  return (
    <div
      className={`absolute bottom-0 top-0 translate-x-1/2 ${tall ? 'w-[12px]' : 'w-[10px]'}`}
      style={{ right: `${value}%` }}
    >
      <HairpinStem pin={pin} border={border} tall={tall} />
    </div>
  )
}

/** Remote markers during guessing: short CSS slide — no spring. */
const RemoteHairpin = memo(function RemoteHairpin({ value, color }) {
  const pin = color?.pin ?? 'bg-violet-600'
  const border = color?.border ?? 'border-violet-600'
  return (
    <div
      className="absolute bottom-0 top-0 w-[10px] translate-x-1/2 will-change-[right]"
      style={{ right: `${value}%`, transition: 'right 70ms linear' }}
    >
      <HairpinStem pin={pin} border={border} />
    </div>
  )
})

/**
 * Multi-player spectrum with hairpin markers.
 * markers: [{ id, name, value, canDrag }]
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

        <div className="pointer-events-none absolute inset-x-0 bottom-0 top-4">
          {markers.map((m) =>
            m.id === selfId && canDrag ? (
              <DragHairpin key={m.id} motionValue={dragX} color={getPlayerColor(m.id)} />
            ) : (
              <RemoteHairpin key={m.id} value={m.value} color={getPlayerColor(m.id)} />
            ),
          )}
          {averageMarkers.map((m) => (
            <AverageHairpinMarker key={m.id} value={m.value} />
          ))}
        </div>
      </div>

      {markers.length > 0 && (
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
          {markers.map((m) => {
            const c = getPlayerColor(m.id)
            return (
              <span key={m.id} className={`text-sm font-semibold ${c.text}`}>
                {m.name}
                {m.id === selfId ? ' (أنت)' : ''}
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
