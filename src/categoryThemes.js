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
    pageTitle: 'font-black text-orange-700',
    pageBg: 'min-h-screen bg-gradient-to-b from-orange-300 via-orange-200 to-orange-100',
    pageSubtitle: 'font-semibold text-orange-900',
    categoryBanner:
      'border-orange-800 bg-gradient-to-l from-orange-600 to-red-600 text-white shadow-lg ring-2 ring-orange-400/50',
    phaseViolet: 'border-2 border-orange-600 bg-orange-300 text-orange-950 shadow-md',
    phaseAmber: 'border-2 border-amber-600 bg-amber-300 text-amber-950 shadow-md',
    card: 'border-2 border-orange-500 bg-orange-100 shadow-md',
    primaryBtn: 'bg-orange-800 text-white shadow-sm hover:bg-orange-900',
    secondaryBtn: 'border-2 border-orange-600 bg-white text-orange-950 hover:bg-orange-50',
    clueBanner: 'bg-orange-700 text-white shadow-md',
    clueBannerLabel: 'text-orange-100',
    inputFocus: 'focus:border-orange-600 focus:ring-orange-300',
    scoreAccent: 'text-orange-800',
    revealHeader: 'border border-orange-600 bg-orange-700 text-white',
    revealHeaderSub: 'text-orange-100',
    timerLarge: 'text-5xl font-black tabular-nums text-orange-700',
  },
  animals: {
    ...THEME_BASE,
    key: 'animals',
    pageTitle: 'font-black text-emerald-800',
    pageBg: 'min-h-screen bg-gradient-to-b from-emerald-300 via-emerald-200 to-lime-100',
    pageSubtitle: 'font-semibold text-emerald-950',
    categoryBanner:
      'border-emerald-900 bg-gradient-to-l from-emerald-700 to-teal-700 text-white shadow-lg ring-2 ring-emerald-400/50',
    phaseViolet: 'border-2 border-emerald-700 bg-emerald-300 text-emerald-950 shadow-md',
    phaseAmber: 'border-2 border-lime-700 bg-lime-300 text-lime-950 shadow-md',
    card: 'border-2 border-emerald-600 bg-emerald-100 shadow-md',
    primaryBtn: 'bg-emerald-900 text-white shadow-sm hover:bg-emerald-950',
    secondaryBtn: 'border-2 border-emerald-700 bg-white text-emerald-950 hover:bg-emerald-50',
    clueBanner: 'bg-emerald-800 text-white shadow-md',
    clueBannerLabel: 'text-emerald-100',
    inputFocus: 'focus:border-emerald-700 focus:ring-emerald-300',
    scoreAccent: 'text-emerald-900',
    revealHeader: 'border border-emerald-700 bg-emerald-800 text-white',
    revealHeaderSub: 'text-emerald-100',
    timerLarge: 'text-5xl font-black tabular-nums text-emerald-800',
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
