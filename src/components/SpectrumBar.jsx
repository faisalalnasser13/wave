import { bandStyles } from '../lib/scoring'
import { ScoreLegend, SpectrumAxis, SpectrumTrack } from './spectrumShared'

export default function SpectrumBar({ left, right, targetCenter, showTarget }) {
  const bands = showTarget && targetCenter != null ? bandStyles(targetCenter) : []

  return (
    <SpectrumAxis left={left} right={right}>
      <SpectrumTrack bands={bands} />
      {showTarget && bands.length > 0 && <ScoreLegend />}
    </SpectrumAxis>
  )
}
