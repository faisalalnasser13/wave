import { bandStyles } from '../lib/scoring'
import {
  ScoreLegend,
  SpectrumLabels,
  SpectrumTrack,
} from './spectrumShared'

export default function SpectrumBar({ left, right, targetCenter, showTarget }) {
  const bands = showTarget && targetCenter != null ? bandStyles(targetCenter) : []

  return (
    <div className="flex flex-col gap-3">
      <SpectrumLabels left={left} right={right} />
      <SpectrumTrack bands={bands} />
      {showTarget && bands.length > 0 && <ScoreLegend />}
    </div>
  )
}
