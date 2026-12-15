import { useMotionValue, useTransform } from 'framer-motion'
import { memo, useCallback, useEffect, useRef } from 'react'
import { AVERAGE_MARKER_LABEL } from '../lib/guessAverage'
import SpectrumPin from './SpectrumPin'
import { getTeamAverageColor } from '../lib/teamColors'
import { clampSpectrumValue } from '../lib/spectrumValue'
import { bandStyles } from '../lib/scoring'
import { ScoreLegend, SpectrumAxis, TargetBands } from './spectrumShared'

const SYNC_MS = 35

function pointerToValue(clientX, trackEl) {
  const rect = trackEl.getBoundingClientRect()
  const fromRight = rect.right - clientX
  return clampSpectrumValue((fromRight / rect.width) * 100)
}

// Reserve space for coincident pins without moving the drag surface mid-gesture.
function DialLane({ team, markers, averageMarkers, selfId, dragRight }) {
  const players = markers.filter(m => m.team === team)
  const mean = players.length > 1 && averageMarkers.find(m => m.team === team)
  const levels = []
  function riseFor(value) {
    let level = levels.findIndex(row => row.every(v => Math.abs(v - value) >= 5))
    if (level < 0) level = levels.push([]) - 1
    levels[level].push(value)
    return 14 + level * 12
  }
  const height = players.length ? 20 + (players.length > 1 ? players.length * 12 : 0) : 10
  return <div className="pin-lane" data-side={team} style={{height}}>
    {players.map(m => <SpectrumPin key={m.id} marker={m} rise={riseFor(m.value)}
      selected={m.id === selfId} right={m.canDrag ? dragRight : undefined}/>)}
    {mean && <SpectrumPin marker={mean} rise={riseFor(mean.value)} mean/>}
  </div>
}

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

  const dragRight = useTransform(dragX, value => value + '%')
  const laneProps = { markers, averageMarkers, selfId, dragRight }

  return (
    <SpectrumAxis left={left} right={right}>
      <div
        ref={trackRef}
        className={`dial-strip ${canDrag ? 'cursor-grab touch-none active:cursor-grabbing' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <DialLane team="a" {...laneProps}/>
        <div className="pin-bands"><TargetBands bands={bands}/></div>
        <DialLane team="b" {...laneProps}/>
      </div>

      {(markers.length > 0 || averageMarkers.length > 0) && (
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
          {markers.map((m) => {
            return (
              <span key={m.id} className="text-sm font-semibold" style={{color:m.color}}>
                {m.name}
                {m.id === selfId ? ' (أنت)' : ''}
                {m.confirmed && <b className="ready" aria-label="تم التأكيد"> ✓</b>}
              </span>
            )
          })}
          {averageMarkers.map((m) => {
            return (
              <span key={m.id} className="text-sm font-semibold" style={{color:getTeamAverageColor(m.team)}}>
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
