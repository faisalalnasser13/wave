import { motion, useMotionValue, useTransform } from 'framer-motion'
import { useCallback, useEffect, useRef } from 'react'
import { getPlayerColor } from '../lib/playerColors'
import { bandStyles } from '../lib/scoring'
import { ScoreLegend, SpectrumAxis, TargetBands } from './spectrumShared'

function pointerToValue(clientX, trackEl) {
  const rect = trackEl.getBoundingClientRect()
  const fromRight = rect.right - clientX
  return Math.max(0, Math.min(100, Math.round((fromRight / rect.width) * 100)))
}

function HairpinStem({ pin, border }) {
  return (
    <div className="relative h-full w-full">
      <div
        className={`absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-t-full border-2 border-b-0 ${border}`}
      />
      <div className={`absolute bottom-0 left-1/2 top-2 w-1 -translate-x-1/2 rounded-full ${pin}`} />
    </div>
  )
}

function DragHairpin({ motionValue, color }) {
  const pin = color?.pin ?? 'bg-violet-600'
  const border = color?.border ?? 'border-violet-600'
  const right = useTransform(motionValue, (v) => `${v}%`)
  return (
    <motion.div className="absolute bottom-0 top-0 w-[10px] -translate-x-1/2" style={{ right }}>
      <HairpinStem pin={pin} border={border} />
    </motion.div>
  )
}

/** Vertical hairpin marker (| with curved top). */
export function HairpinMarker({ value, color, animate = true }) {
  const pin = color?.pin ?? 'bg-violet-600'
  const border = color?.border ?? 'border-violet-600'

  if (animate) {
    return (
      <motion.div
        className="absolute bottom-0 top-0 w-[10px] -translate-x-1/2"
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
      className="absolute bottom-0 top-0 w-[10px] -translate-x-1/2"
      style={{ right: `${value}%` }}
    >
      <HairpinStem pin={pin} border={border} />
    </div>
  )
}

/**
 * Multi-player spectrum with hairpin markers.
 * markers: [{ id, name, value, canDrag }]
 */
export default function SpectrumDial({
  left,
  right,
  targetCenter,
  showTarget,
  markers = [],
  selfId,
  onDialChange,
}) {
  const trackRef = useRef(null)
  const draggingRef = useRef(false)
  const lastWriteRef = useRef(0)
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

  const throttledWrite = useCallback(
    (value) => {
      const now = Date.now()
      if (now - lastWriteRef.current < 100) return
      lastWriteRef.current = now
      onDialChange?.(value)
    },
    [onDialChange],
  )

  const applyPointer = (clientX, finalWrite = false) => {
    if (!canDrag || !trackRef.current) return
    const v = pointerToValue(clientX, trackRef.current)
    dragX.set(v)
    if (finalWrite) onDialChange?.(v)
    else throttledWrite(v)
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
        <div className="absolute inset-x-0 bottom-0 top-4 overflow-hidden rounded-full border border-neutral-200 bg-white shadow-inner">
          <TargetBands bands={bands} />
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 top-4">
          {markers.map((m) =>
            m.id === selfId && canDrag ? (
              <DragHairpin key={m.id} motionValue={dragX} color={getPlayerColor(m.id)} />
            ) : (
              <HairpinMarker
                key={m.id}
                value={m.value}
                color={getPlayerColor(m.id)}
                animate
              />
            ),
          )}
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
