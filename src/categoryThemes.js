import { getCategoryThemeKey, isCategoryRound } from './categoryRounds'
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

const THEMES = {
  default: DEFAULT_THEME,
  food: {
    ...THEME_BASE,
    key: 'food',
    pageTitle: 'text-orange-700',
    pageBg: 'bg-gradient-to-b from-orange-50/80 to-transparent',
    categoryBanner: 'border-orange-300 bg-orange-100 text-orange-950',
    phaseViolet: 'border-orange-300 bg-orange-50 text-orange-950',
    phaseAmber: 'border-amber-400 bg-amber-100 text-amber-950',
    card: 'border-orange-200 bg-orange-50/50',
    primaryBtn: 'bg-orange-600 text-white hover:bg-orange-700',
    secondaryBtn: 'border border-orange-300 bg-orange-50 text-orange-900 hover:bg-orange-100',
    clueBanner: 'bg-orange-100 text-orange-950',
    clueBannerLabel: 'text-orange-800',
    inputFocus: 'focus:border-orange-500 focus:ring-orange-200',
    scoreAccent: 'text-orange-700',
    revealHeader: 'bg-orange-100 text-orange-950',
    revealHeaderSub: 'text-orange-800',
  },
  animals: {
    ...THEME_BASE,
    key: 'animals',
    pageTitle: 'text-emerald-700',
    pageBg: 'bg-gradient-to-b from-emerald-50/80 to-transparent',
    categoryBanner: 'border-emerald-300 bg-emerald-100 text-emerald-950',
    phaseViolet: 'border-emerald-300 bg-emerald-50 text-emerald-950',
    phaseAmber: 'border-lime-400 bg-lime-100 text-lime-950',
    card: 'border-emerald-200 bg-emerald-50/50',
    primaryBtn: 'bg-emerald-600 text-white hover:bg-emerald-700',
    secondaryBtn: 'border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100',
    clueBanner: 'bg-emerald-100 text-emerald-950',
    clueBannerLabel: 'text-emerald-800',
    inputFocus: 'focus:border-emerald-500 focus:ring-emerald-200',
    scoreAccent: 'text-emerald-700',
    revealHeader: 'bg-emerald-100 text-emerald-950',
    revealHeaderSub: 'text-emerald-800',
  },
  lightning: {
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
    timerLarge: 'text-5xl font-black tabular-nums text-orange-400',
  },
}

export function getRoundTheme(round) {
  if (isLightningRound(round)) return THEMES.lightning
  if (isCategoryRound(round)) {
    const themeKey = getCategoryThemeKey(round)
    return THEMES[themeKey] ?? DEFAULT_THEME
  }
  return DEFAULT_THEME
}

/** @deprecated use getRoundTheme */
export function getCategoryTheme(round) {
  return getRoundTheme(round)
}
