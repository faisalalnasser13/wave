import { useLayoutEffect, useRef, useState } from 'react'
import { bandStyles } from '../lib/scoring'
import { TargetBands } from './spectrumShared'

import SpectrumPin from './SpectrumPin'

// Keep the actual pin positions fixed. Place isolated names directly over their
// heads and stagger crowded labels beside the stems, starting at the strip.
export function layoutPins(markers, widths, width, mean) {
  const positions = markers.map(m => (100 - m.value) * width / 100)
  const meanX = mean ? (100 - mean.value) * width / 100 : null
  const boxes = []
  let height = 0
  let meanRise = 24
  const pins = positions.map((x, i) => {
    const w = Math.min(widths[i] || 54, width)
    const clamp = left => Math.max(0, Math.min(width - w, left))
    const center = clamp(x - w / 2)
    const near = positions.filter(other => Math.abs(x - other) < 30)
    if (mean && Math.abs(x - meanX) < 10) near.push(meanX)
    const choices = [Math.min(...near) - w - 7, Math.max(...near) + 7]
    if (i % 2) choices.reverse()
    const options = choices.filter(left => left >= 0 && left + w <= width &&
      positions.every(p => p < left || p > left + w))
    if (near.length === 1 || !options.length) options.unshift(center)
    let rise = 14
    let left
    while (left == null) {
      left = options.find(l => !boxes.some(b =>
        Math.abs(b.label - (rise + (l === center ? 20 : 0))) < 44 && l < b.end && l + w > b.start))
      if (left == null || boxes.some(b => Math.abs(b.x - x) < 10 && Math.abs(b.rise - rise) < 11)) {
        left = undefined
        rise += 22
      }
    }
    const offset = left === center ? 20 : 0
    boxes.push({ start:left, end:left+w, x, rise, label:rise+offset })
    height = Math.max(height, rise + offset + 22)
    if (mean && Math.abs(x - meanX) < 11) meanRise = Math.max(meanRise, rise + 13)
    return { left, rise, offset }
  })
  return { pins, height: Math.max(height, mean ? meanRise + 9 : 0), meanRise }
}

function PinLane({ team, markers, mean, active, select }) {
  const lane = useRef(null)
  const [size, setSize] = useState({width:300, widths:[]})
  useLayoutEffect(() => {
    const el = lane.current
    const labels = [...el.querySelectorAll('button')]
    function measure() {
      const width = el.clientWidth
      const widths = labels.map(b => b.offsetWidth)
      if (width) setSize(old => old.width === width && old.widths.join() === widths.join()
        ? old : { width, widths })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    labels.forEach(b => observer.observe(b))
    return () => observer.disconnect()
  }, [markers.length])
  const { pins, height, meanRise } = layoutPins(markers, size.widths, size.width, mean)
  return <div className="pin-lane" data-side={team} ref={lane} style={{height}}>
    {markers.map((m,i) => {
      const {left,rise,offset} = pins[i]
      const selected = active === m.guesserId
      return <div key={m.guesserId} style={{color:m.color}}>
        <button type="button" dir="auto" aria-pressed={selected}
          style={{left, '--distance': (rise+offset-22)+'px'}}
          onClick={() => select(selected ? null : m.guesserId)}>
          <bdi>{m.name || '—'}</bdi>
        </button>
        <SpectrumPin marker={m} rise={rise} selected={selected} muted={!!active}/>
      </div>
    })}
    {mean && <SpectrumPin marker={mean} rise={meanRise} mean/>}
  </div>
}

export default function SpectrumRevealBar({ left, right, submissionMarkers, averageMarkers, targetCenter }) {
  const [active, select] = useState(null)
  function lane(team) {
    const markers = submissionMarkers.filter(m => m.team === team)
    const mean = markers.length > 1 && averageMarkers.find(m => m.team === team)
    return <PinLane team={team} markers={markers} mean={mean} active={active} select={select}/>
  }
  return <div className="pin-spectrum" dir="ltr">
    <bdi>{left}</bdi>
    <div className="pin-strip">
      {lane('a')}
      <div className="pin-bands"><TargetBands bands={bandStyles(targetCenter)}/></div>
      {lane('b')}
    </div>
    <bdi>{right}</bdi>
  </div>
}
