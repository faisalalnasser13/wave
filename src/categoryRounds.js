/**
 * roundSeq values that become category (theme) rounds
 *
 * To add a category: append one block here. Set `palette` to any key from
 * CATEGORY_PALETTES in categoryPalettes.js (orange, emerald, violet, rose, sky).
 * Only add a new palette when you need a color family that does not exist yet.
 */
export const CATEGORY_ROUND_NUMBERS = [4, 6]

export const CATEGORY_DEFS = {
  food: {
    id: 'food',
    label: 'طعام',
    bannerIcon: '🍽️',
    palette: 'orange',
    roundHint: 'كل الكلمات عن الطعام',
    cluePlaceholder: 'مثال: تفاح',
    spectrums: [
      { left: 'حلو', right: 'حامض' },
      { left: 'قهوة', right: 'شاي' },
      { left: 'بارد', right: 'ساخن' },
      { left: 'طازج', right: 'مجمّد' },
      { left: 'مالح', right: 'فاتر' },
      { left: 'خفيف', right: 'دسم' },
    ],
  },
  animals: {
    id: 'animals',
    label: 'حيوانات',
    bannerIcon: '🦁',
    palette: 'emerald',
    roundHint: 'كل الكلمات عن الحيوانات',
    cluePlaceholder: 'مثال: أسد',
    spectrums: [
      { left: 'أليف', right: 'بري' },
      { left: 'صغير', right: 'كبير' },
      { left: 'بطيء', right: 'سريع' },
      { left: 'هادئ', right: 'مفترس' },
      { left: 'بري', right: 'مدلّل' },
      { left: 'طائر', right: 'زاحف' },
    ],
  },
}

export function isCategoryRoundNumber(roundSeq) {
  return CATEGORY_ROUND_NUMBERS.includes(Number(roundSeq))
}

export function isCategoryRound(round) {
  return round?.roundType === 'category'
}

export function getCategoryDef(categoryId) {
  return CATEGORY_DEFS[categoryId] ?? null
}

export function getCategoryLabel(round) {
  if (!isCategoryRound(round)) return null
  return getCategoryDef(round.categoryId)?.label ?? null
}

export function getCategoryPalette(round) {
  if (!isCategoryRound(round)) return null
  return getCategoryDef(round.categoryId)?.palette ?? null
}

export function getCategoryCluePlaceholder(round) {
  if (!isCategoryRound(round)) return null
  return getCategoryDef(round.categoryId)?.cluePlaceholder ?? null
}

export function getCategoryRoundHint(round) {
  if (!isCategoryRound(round)) return null
  return getCategoryDef(round.categoryId)?.roundHint ?? null
}

export function getCategoryBannerIcon(round) {
  if (!isCategoryRound(round)) return null
  return getCategoryDef(round.categoryId)?.bannerIcon ?? null
}

export function getCategorySpectrum(round) {
  const def = getCategoryDef(round?.categoryId)
  const idx = round?.spectrumIndex
  if (!def || idx == null || !def.spectrums[idx]) return null
  const s = def.spectrums[idx]
  return { left: s.left, right: s.right, index: idx }
}

export function pickCategory(usedCategories = {}) {
  const ids = Object.keys(CATEGORY_DEFS)
  let pool = { ...(usedCategories ?? {}) }
  let available = ids.filter((id) => !pool[id])
  if (available.length === 0) {
    pool = {}
    available = ids
  }
  const pick = available[Math.floor(Math.random() * available.length)]
  return { categoryId: pick, usedCategories: { ...pool, [pick]: true } }
}

export function pickCategorySpectrum(categoryId, usedForCategory = {}) {
  const def = CATEGORY_DEFS[categoryId]
  if (!def?.spectrums?.length) {
    throw new Error('فئة غير معروفة')
  }
  const spectrums = def.spectrums
  let pool = { ...(usedForCategory ?? {}) }
  let used = new Set(Object.keys(pool).map(Number))
  let available = spectrums.map((_, i) => i).filter((i) => !used.has(i))
  if (available.length === 0) {
    pool = {}
    available = spectrums.map((_, i) => i)
  }
  const index = available[Math.floor(Math.random() * available.length)]
  return {
    index,
    spectrum: spectrums[index],
    usedForCategory: { ...pool, [index]: true },
  }
}
