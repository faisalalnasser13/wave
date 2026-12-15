import { motion } from 'framer-motion'
import { getTeamAverageColor } from '../lib/teamColors'

export default function SpectrumPin({ marker, rise, right, mean, selected, muted }) {
  const color = mean ? getTeamAverageColor(marker.team) : marker.color
  const state = selected ? ' chosen' : muted ? ' muted-pin' : ''
  return <motion.i aria-hidden="true" data-mean={mean ? marker.team : undefined}
    className={'guess-pin' + (mean ? ' mean-pin' : '') + state}
    style={{ color, right: right ?? marker.value + '%', '--rise': rise + 'px' }}/>
}
