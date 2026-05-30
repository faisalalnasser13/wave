import { motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { bandStyles } from '../lib/scoring'
import {
  ScoreLegend,
  SpectrumLabels,
  TargetBands,
} from './spectrumShared'

const KNOB_SIZE = 32

function pointerToValue(clientX, trackEl) {
  const rect = trackEl.getBoundingClientRect()
  const fromRight = rect.right - clientX
  return Math.max(0, Math.min(100, Math.round((fromRight / rect.width) * 100)))
}

export default function SpectrumDial({
  left,
  right,
  targetCenter,
  showTarget,
  dial = 50,
  canDrag,
  onDialChange,
}) {
  const trackRef = useRef(null)
  const draggingRef = useRef(false)
  const lastWriteRef = useRef(0)
  const [localValue, setLocalValue] = useState(dial ?? 50)
  const [displayValue, setDisplayValue] = useState(dial ?? 50)

  const bands = showTarget && targetCenter != null ? bandStyles(targetCenter) : []

  useEffect(() => {
    if (draggingRef.current) return
    setDisplayValue(dial ?? 50)
    setLocalValue(dial ?? 50)
  }, [dial])

  const throttledWrite = useCallback(
    (value) => {
      const now = Date.now()
      if (now - lastWriteRef.current < 100) return
      lastWriteRef.current = now
      onDialChange?.(value)
    },
    [onDialChange],
  )

  const handlePointerDown = (e) => {
    if (!canDrag || !trackRef.current) return
    draggingRef.current = true
    trackRef.current.setPointerCapture(e.pointerId)
    const v = pointerToValue(e.clientX, trackRef.current)
    setLocalValue(v)
    setDisplayValue(v)
    throttledWrite(v)
  }

  const handlePointerMove = (e) => {
    if (!draggingRef.current || !trackRef.current) return
    const v = pointerToValue(e.clientX, trackRef.current)
    setLocalValue(v)
    setDisplayValue(v)
    throttledWrite(v)
  }

  const handlePointerUp = (e) => {
    if (!draggingRef.current || !trackRef.current) return
    draggingRef.current = false
    trackRef.current.releasePointerCapture(e.pointerId)
    const v = pointerToValue(e.clientX, trackRef.current)
    setLocalValue(v)
    setDisplayValue(v)
    onDialChange?.(v)
  }

  const knobRight = `calc(${canDrag ? localValue : displayValue}% - ${KNOB_SIZE / 2}px)`

  return (
    <div className="flex flex-col gap-3">
      <SpectrumLabels left={left} right={right} />

      <div
        ref={trackRef}
        className={`relative h-14 ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="absolute inset-0 overflow-hidden rounded-full border border-neutral-200 bg-white shadow-inner">
          <TargetBands bands={bands} />
        </div>

        <motion.div
          className="absolute top-1/2 z-10 -translate-y-1/2 rounded-full border-4 border-violet-600 bg-white shadow-md"
          style={{
            width: KNOB_SIZE,
            height: KNOB_SIZE,
            right: knobRight,
          }}
          animate={
            canDrag
              ? undefined
              : {
                  right: `calc(${displayValue}% - ${KNOB_SIZE / 2}px)`,
                }
          }
          transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.6 }}
        />
      </div>

      {showTarget && bands.length > 0 && <ScoreLegend />}
    </div>
  )
}
