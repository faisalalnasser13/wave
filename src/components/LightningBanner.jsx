import { DUEL_ROUND_LABEL } from '../lightningRound'

export default function LightningBanner({ theme }) {
  const bannerClass =
    theme?.lightningBanner ||
    'border-orange-500/60 bg-neutral-800 text-orange-100'

  return (
    <p className={`rounded-xl border-2 px-4 py-3 text-center text-2xl font-bold ${bannerClass}`}>
      ⚔️ {DUEL_ROUND_LABEL}
    </p>
  )
}
