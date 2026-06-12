const THEME_BASE = {
  timerLarge: '',
  pageSubtitle: 'text-neutral-600',
  lightningBanner: '',
}

/**
 * Reusable aggressive category palettes. Pick one per category in CATEGORY_DEFS —
 * you do not need a new theme block for each category.
 */
export const CATEGORY_PALETTES = {
  orange: {
    ...THEME_BASE,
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
    timerLarge: 'text-6xl font-black tabular-nums text-orange-700 sm:text-7xl',
  },
  emerald: {
    ...THEME_BASE,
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
    timerLarge: 'text-6xl font-black tabular-nums text-emerald-800 sm:text-7xl',
  },
  violet: {
    ...THEME_BASE,
    pageTitle: 'font-black text-violet-800',
    pageBg: 'min-h-screen bg-gradient-to-b from-violet-300 via-violet-200 to-purple-100',
    pageSubtitle: 'font-semibold text-violet-950',
    categoryBanner:
      'border-violet-900 bg-gradient-to-l from-violet-700 to-purple-700 text-white shadow-lg ring-2 ring-violet-400/50',
    phaseViolet: 'border-2 border-violet-700 bg-violet-300 text-violet-950 shadow-md',
    phaseAmber: 'border-2 border-fuchsia-700 bg-fuchsia-300 text-fuchsia-950 shadow-md',
    card: 'border-2 border-violet-600 bg-violet-100 shadow-md',
    primaryBtn: 'bg-violet-900 text-white shadow-sm hover:bg-violet-950',
    secondaryBtn: 'border-2 border-violet-700 bg-white text-violet-950 hover:bg-violet-50',
    clueBanner: 'bg-violet-800 text-white shadow-md',
    clueBannerLabel: 'text-violet-100',
    inputFocus: 'focus:border-violet-700 focus:ring-violet-300',
    scoreAccent: 'text-violet-900',
    revealHeader: 'border border-violet-700 bg-violet-800 text-white',
    revealHeaderSub: 'text-violet-100',
    timerLarge: 'text-6xl font-black tabular-nums text-violet-800 sm:text-7xl',
  },
  rose: {
    ...THEME_BASE,
    pageTitle: 'font-black text-rose-800',
    pageBg: 'min-h-screen bg-gradient-to-b from-rose-300 via-rose-200 to-pink-100',
    pageSubtitle: 'font-semibold text-rose-950',
    categoryBanner:
      'border-rose-900 bg-gradient-to-l from-rose-700 to-pink-700 text-white shadow-lg ring-2 ring-rose-400/50',
    phaseViolet: 'border-2 border-rose-700 bg-rose-300 text-rose-950 shadow-md',
    phaseAmber: 'border-2 border-pink-700 bg-pink-300 text-pink-950 shadow-md',
    card: 'border-2 border-rose-600 bg-rose-100 shadow-md',
    primaryBtn: 'bg-rose-900 text-white shadow-sm hover:bg-rose-950',
    secondaryBtn: 'border-2 border-rose-700 bg-white text-rose-950 hover:bg-rose-50',
    clueBanner: 'bg-rose-800 text-white shadow-md',
    clueBannerLabel: 'text-rose-100',
    inputFocus: 'focus:border-rose-700 focus:ring-rose-300',
    scoreAccent: 'text-rose-900',
    revealHeader: 'border border-rose-700 bg-rose-800 text-white',
    revealHeaderSub: 'text-rose-100',
    timerLarge: 'text-6xl font-black tabular-nums text-rose-800 sm:text-7xl',
  },
  sky: {
    ...THEME_BASE,
    pageTitle: 'font-black text-sky-800',
    pageBg: 'min-h-screen bg-gradient-to-b from-sky-300 via-sky-200 to-cyan-100',
    pageSubtitle: 'font-semibold text-sky-950',
    categoryBanner:
      'border-sky-900 bg-gradient-to-l from-sky-700 to-cyan-700 text-white shadow-lg ring-2 ring-sky-400/50',
    phaseViolet: 'border-2 border-sky-700 bg-sky-300 text-sky-950 shadow-md',
    phaseAmber: 'border-2 border-cyan-700 bg-cyan-300 text-cyan-950 shadow-md',
    card: 'border-2 border-sky-600 bg-sky-100 shadow-md',
    primaryBtn: 'bg-sky-900 text-white shadow-sm hover:bg-sky-950',
    secondaryBtn: 'border-2 border-sky-700 bg-white text-sky-950 hover:bg-sky-50',
    clueBanner: 'bg-sky-800 text-white shadow-md',
    clueBannerLabel: 'text-sky-100',
    inputFocus: 'focus:border-sky-700 focus:ring-sky-300',
    scoreAccent: 'text-sky-900',
    revealHeader: 'border border-sky-700 bg-sky-800 text-white',
    revealHeaderSub: 'text-sky-100',
    timerLarge: 'text-6xl font-black tabular-nums text-sky-800 sm:text-7xl',
  },
}

const DEFAULT_CATEGORY_PALETTE = 'violet'

export function buildCategoryTheme(paletteKey, categoryId) {
  const palette = CATEGORY_PALETTES[paletteKey] ?? CATEGORY_PALETTES[DEFAULT_CATEGORY_PALETTE]
  return { ...palette, key: categoryId ?? paletteKey }
}
