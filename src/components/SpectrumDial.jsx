import { useMotionValue, useTransform } from 'framer-motion'
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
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

// Interpolate each remote position once so the pin and its name share every
// frame, including the frames when two players cross between network updates.
function useOpponentPositions(markers, enabled) {
  const current = useRef(new Map())
  const [positions, setPositions] = useState(current.current)
  useLayoutEffect(() => {
    if (!enabled) return
    const start = current.current
    const targets = new Map(markers.map(m => [m.id, m.value]))
    if (start.size === targets.size && markers.every(m => start.get(m.id) === m.value)) return

    function show(values) {
      current.current = values
      setPositions(values)
    }
    if (!start.size || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(targets)
      return
    }
    const began = performance.now()
    let frame
    function tick(now) {
      const progress = Math.max(0, (now - began) / 75)
      if (progress >= 1) return show(targets)
      const next = new Map()
      for (const [id, target] of targets) {
        const from = start.get(id) ?? target
        next.set(id, target + (from - target) * (1 - progress) ** 2)
      }
      show(next)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [markers, enabled])
  return enabled ? markers.map(m => ({ ...m, value:positions.get(m.id) ?? m.value })) : markers
}

// Labels follow the live pins from above, including red pins with downward heads.
function OpponentLabels({ markers }) {
  const container = useRef(null)
  const [size, setSize] = useState({ width:300, widths:[] })
  useLayoutEffect(() => {
    const el = container.current
    const measure = () => {
      const width = el.clientWidth
      const widths = Array.from(el.children, label => label.offsetWidth)
      if (width) setSize(old => old.width === width && old.widths.join() === widths.join()
        ? old : {width, widths})
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    for (const label of el.children) observer.observe(label)
    return () => observer.disconnect()
  }, [markers.length])

  const rows = []
  const labels = markers.map((m, i) => {
    const width = Math.min(size.widths[i] ?? 50, size.width)
    const x = size.width * (100 - m.value) / 100
    const left = Math.max(0, Math.min(x - width / 2, size.width - width))
    let row = rows.findIndex(items => items.every(item =>
      left > item.end + 6 || left + width + 6 < item.start))
    if (row < 0) row = rows.push([]) - 1
    rows[row].push({start:left, end:left+width})
    return <span dir="auto" key={m.id} style={{left, bottom:row*23, color:m.color}}>
      <bdi>{m.name || '—'}</bdi>
      {m.confirmed && <b className="ready" aria-label="تم التأكيد"> ✓</b>}
    </span>
  })
  return <div className="opponent-labels" ref={container} style={{height:markers.length*23}}>
    {labels}
  </div>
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
  labelOpponents = false,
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
  const displayed = useOpponentPositions(markers, labelOpponents)
  const laneProps = { markers:displayed, averageMarkers, selfId, dragRight }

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
        {labelOpponents && <OpponentLabels markers={displayed}/>}
        <DialLane team="a" {...laneProps}/>
        <div className="pin-bands"><TargetBands bands={bands}/></div>
        <DialLane team="b" {...laneProps}/>
      </div>

      {((!labelOpponents && markers.length > 0) || averageMarkers.length > 0) && (
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
          {!labelOpponents && markers.map((m) => {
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
