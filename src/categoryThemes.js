import { getCategoryDef, isCategoryRound } from './categoryRounds'
import { buildCategoryTheme } from './categoryPalettes'
import { isLightningRound } from './lightningRound'

const THEME_BASE = {
  timerLarge: '',
  pageSubtitle: 'text-neutral-600',
  lightningBanner: '',
}

/** Default violet game theme */
export const DEFAULT_THEME = {
  ...THEME_BASE,
  key: 'default',
  pageTitle: 'text-violet-700',
  pageBg: '',
  categoryBanner: '',
  phaseViolet: 'border-violet-200 bg-violet-50 text-violet-900',
  phaseAmber: 'border-amber-200 bg-amber-50 text-amber-900',
  card: 'border-neutral-200 bg-white',
  primaryBtn: 'bg-violet-600 text-white hover:bg-violet-700',
  secondaryBtn: 'border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50',
  clueBanner: 'bg-amber-50 text-amber-950',
  clueBannerLabel: 'text-amber-800',
  inputFocus: 'focus:border-violet-500 focus:ring-violet-200',
  scoreAccent: 'text-violet-700',
  revealHeader: 'bg-violet-50 text-violet-900',
  revealHeaderSub: 'text-violet-800',
}

const LIGHTNING_THEME = {
  ...THEME_BASE,
  key: 'lightning',
  pageTitle: 'text-orange-400',
  pageBg: 'bg-neutral-900 min-h-screen',
  pageSubtitle: 'text-neutral-400',
  categoryBanner: '',
  lightningBanner: 'border-orange-500/60 bg-neutral-800 text-orange-100',
  phaseViolet: 'border-orange-500/50 bg-neutral-800 text-orange-50',
  phaseAmber: 'border-orange-500/50 bg-neutral-800 text-orange-50',
  card: 'border-neutral-700 bg-neutral-800 text-neutral-100',
  primaryBtn: 'bg-orange-500 text-neutral-950 hover:bg-orange-400',
  secondaryBtn: 'border border-neutral-600 bg-neutral-800 text-neutral-100 hover:bg-neutral-700',
  clueBanner: 'bg-neutral-700 text-orange-50',
  clueBannerLabel: 'text-orange-300',
  inputFocus: 'focus:border-orange-500 focus:ring-orange-500/30',
  scoreAccent: 'text-orange-400',
  revealHeader: 'bg-neutral-800 text-orange-50 border border-orange-500/40',
  revealHeaderSub: 'text-orange-300',
  timerLarge: 'text-6xl font-black tabular-nums text-orange-400 sm:text-7xl',
}

export function getRoundTheme(round) {
  if (isLightningRound(round)) return LIGHTNING_THEME
  if (isCategoryRound(round)) {
    const def = getCategoryDef(round.categoryId)
    return buildCategoryTheme(def?.palette, def?.id)
  }
  return DEFAULT_THEME
}

/** @deprecated use getRoundTheme */
export function getCategoryTheme(round) {
  return getRoundTheme(round)
}
