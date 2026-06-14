/**
 * Category (theme) rounds — scheduled probabilistically in roundSchedule.js.
 *
 * To add a category: append one block here. Set `palette` to any key from
 * CATEGORY_PALETTES in categoryPalettes.js (orange, emerald, violet, rose, sky).
 */
export const CATEGORY_DEFS = {
  food: {
    id: 'food',
    label: 'طعام',
    bannerIcon: '🍽️',
    palette: 'orange',
    roundHint: 'طعام: يُسمح بالطعام فقط كتلميح',
    cluePlaceholder: 'مثال: تفاح',
    spectrums: [
      { left: 'حلو', right: 'حامض' },
      { left: 'قهوة', right: 'شاي' },
      { left: 'بارد', right: 'ساخن' },
      { left: 'طازج', right: 'مجمّد' },
      { left: 'مالح', right: 'فاتر' },
      { left: 'خفيف', right: 'دسم' },
      { left: 'مقرمش', right: 'طري' },
      { left: 'لذيذ', right: 'مقرف' },
      { left: 'حار جداً', right: 'بلا نكهة' },
      { left: 'صحي', right: 'يسد الشرايين' },
      { left: 'رخيص', right: 'غالي' },
      { left: 'أكل بيت', right: 'أكل مطاعم' },
      { left: 'أكل يومي', right: 'أكل مناسبات' },
      { left: 'سهل التحضير', right: 'يحتاج طباخاً محترفاً' },
      { left: 'يفتح الشهية', right: 'يسد الشهية' },
      { left: 'خفيف على المعدة', right: 'ثقيل على المعدة' },
      { left: 'يشبع بسرعة', right: 'تأكل كثيراً ولا تشبع' },
      { left: 'متوفر في كل مكان', right: 'يصعب إيجاده' },
      { left: 'تقليدي قديم', right: 'صيحة جديدة' },
      { left: 'يؤكل باليد', right: 'يحتاج سكيناً وشوكة' },
      { left: 'رائحته تملأ المكان', right: 'بلا رائحة' },
      { left: 'مقبلات', right: 'طبق رئيسي' },
      { left: 'محبوب عند الأطفال', right: 'الأطفال يرفضونه' },
      { left: 'يترك يديك نظيفتين', right: 'يلوّث اليدين' },
      { left: 'تحلية', right: 'طبق مالح' },
    ],
  },
  animals: {
    id: 'animals',
    label: 'حيوانات',
    bannerIcon: '🦁',
    palette: 'emerald',
    roundHint: 'حيوانات: يُسمح بالحيوان فقط كتلميح',
    cluePlaceholder: 'مثال: أسد',
    spectrums: [
      { left: 'أليف', right: 'بري' },
      { left: 'صغير', right: 'كبير' },
      { left: 'بطيء', right: 'سريع' },
      { left: 'هادئ', right: 'مفترس' },
      { left: 'بري', right: 'مدلّل' },
      { left: 'طائر', right: 'زاحف' },
      { left: 'جميل', right: 'بشع' },
      { left: 'ذكي', right: 'غبي' },
      { left: 'كسول', right: 'نشيط' },
      { left: 'مضحك', right: 'مخيف' },
      { left: 'نظيف', right: 'متّسخ دائماً' },
      { left: 'وفيّ', right: 'لا يُؤتمن' },
      { left: 'صوته جميل', right: 'صوته مزعج' },
      { left: 'يعيش في البر', right: 'يعيش في البحر' },
      { left: 'موجود حولنا', right: 'نادر جداً' },
      { left: 'محبوب في الكرتون', right: 'دائماً هو الشرير' },
      { left: 'يخاف منك', right: 'تخاف منه' },
      { left: 'يعيش في مجموعات', right: 'يعيش وحيداً' },
      { left: 'لمسه آمن', right: 'لمسه مخاطرة' },
      { left: 'لحمه يؤكل', right: 'لا يؤكل أبداً' },
      { left: 'يتحمل الحر', right: 'لا يعيش إلا في البرد' },
      { left: 'ينام كثيراً', right: 'بالكاد ينام' },
      { left: 'صامت', right: 'تسمعه قبل أن تراه' },
      { left: 'مفيد للإنسان', right: 'مؤذٍ' },
    ],
  },
  jobs: {
    id: 'jobs',
    label: 'مهن',
    bannerIcon: '💼',
    palette: 'violet',
    roundHint: 'مهن: يُسمح بالمهنة فقط كتلميح',
    cluePlaceholder: 'مثال: طبيب',
    spectrums: [
      { left: 'عمل مكتبي', right: 'عمل ميداني' },
      { left: 'شغل عضلات', right: 'شغل دماغ' },
      { left: 'روتيني', right: 'كل يوم مغامرة' },
      { left: 'خطير', right: 'آمن تماماً' },
      { left: 'راتب عالٍ', right: 'راتب ضعيف' },
      { left: 'مكانتها مرموقة', right: 'الناس تستصغرها' },
      { left: 'دوام مريح', right: 'مناوبات وليل' },
      { left: 'مع الناس طوال اليوم', right: 'يعمل وحده' },
      { left: 'لباس رسمي', right: 'يلبس ما يشاء' },
      { left: 'ضغط نفسي عالٍ', right: 'مرتاح البال' },
      { left: 'ممكنة عن بعد', right: 'مستحيلة عن بعد' },
      { left: 'حلم الأطفال', right: 'لا يحلم بها أحد' },
      { left: 'مهنة قديمة جداً', right: 'ظهرت حديثاً' },
      { left: 'تحتاج شهادات', right: 'تُتعلم بالممارسة' },
      { left: 'نتيجة عمله فورية', right: 'نتيجته بعد سنوات' },
      { left: 'واقف طوال اليوم', right: 'جالس طوال اليوم' },
      { left: 'أخطاؤه كارثية', right: 'أخطاؤه بسيطة' },
      { left: 'تحتاج موهبة', right: 'أي شخص يتعلمها' },
      { left: 'إبداعي', right: 'يتبع التعليمات حرفياً' },
      { left: 'لو غاب تعطلت الحياة', right: 'لا أحد يلاحظ غيابه' },
      { left: 'يُستدعى منتصف الليل', right: 'ينتهي عمله بانتهاء الدوام' },
      { left: 'يعرف أسرار الناس', right: 'لا يعرف عنك شيئاً' },
    ],
  },
  places: {
    id: 'places',
    label: 'أماكن',
    bannerIcon: '📍',
    palette: 'rose',
    roundHint: 'أماكن: يُسمح بالمكان فقط كتلميح',
    cluePlaceholder: 'مثال: مكتبة',
    spectrums: [
      { left: 'صاخب', right: 'هادئ' },
      { left: 'مزدحم', right: 'مهجور' },
      { left: 'حار', right: 'بارد' },
      { left: 'نظيف', right: 'متّسخ' },
      { left: 'سياحي', right: 'لا يعرفه إلا أهله' },
      { left: 'للعائلات', right: 'للشباب' },
      { left: 'مجاني', right: 'مكلف' },
      { left: 'قديم وتاريخي', right: 'حديث وعصري' },
      { left: 'طبيعي', right: 'كله إسمنت' },
      { left: 'آمن', right: 'خطير' },
      { left: 'أجمل ليلاً', right: 'أجمل نهاراً' },
      { left: 'مكان صيفي', right: 'مكان شتوي' },
      { left: 'زيارته ٥ دقائق', right: 'تقضي فيه يوماً كاملاً' },
      { left: 'قريب تمشي إليه', right: 'يحتاج سفراً' },
      { left: 'مريح للأعصاب', right: 'يرفع الضغط' },
      { left: 'تذهب إليه برغبتك', right: 'تذهب إليه مضطراً' },
      { left: 'مناسب للأطفال', right: 'لا يناسب الأطفال' },
      { left: 'يحتاج حجزاً مسبقاً', right: 'تدخله مباشرة' },
      { left: 'مكان ترفيه', right: 'مكان قضاء حاجات' },
      { left: 'تأخذ إليه ضيوفك', right: 'تتجنب أخذهم إليه' },
      { left: 'تلتقط فيه الصور', right: 'لا يستحق صورة' },
      { left: 'مفتوح طوال اليوم', right: 'يغلق مبكراً' },
    ],
  },
  objects: {
    id: 'objects',
    label: 'جماد',
    bannerIcon: '📦',
    palette: 'sky',
    roundHint: 'جماد: يُسمح بشيء مادي فقط كتلميح',
    cluePlaceholder: 'مثال: ملعقة',
    spectrums: [
      { left: 'ثقيل', right: 'خفيف' },
      { left: 'ضخم', right: 'يدخل في الجيب' },
      { left: 'قاسٍ', right: 'طري' },
      { left: 'ينكسر بسهولة', right: 'لا ينكسر أبداً' },
      { left: 'تستخدمه يومياً', right: 'مرة في السنة' },
      { left: 'ضروري', right: 'كمالي' },
      { left: 'غالٍ', right: 'رخيص جداً' },
      { left: 'موجود في كل بيت', right: 'نادر' },
      { left: 'قديم الطراز', right: 'تكنولوجيا حديثة' },
      { left: 'صامت', right: 'مزعج' },
      { left: 'خطير', right: 'آمن للأطفال' },
      { left: 'نظيف', right: 'مليء بالجراثيم' },
      { left: 'يعمل بالكهرباء', right: 'لا يحتاج طاقة' },
      { left: 'يضيع باستمرار', right: 'ثابت في مكانه لسنوات' },
      { left: 'هدية ممتازة', right: 'أسوأ هدية ممكنة' },
      { left: 'إذا تعطل يُصلَّح', right: 'إذا تعطل يُرمى' },
      { left: 'يُستعمل مرة ويُرمى', right: 'يدوم لأجيال' },
      { left: 'يحتاج تعلماً', right: 'يستخدمه أي أحد فوراً' },
      { left: 'مكانه المطبخ', right: 'مكانه غرفة النوم' },
      { left: 'أساسي في السفر', right: 'يُترك في البيت دائماً' },
      { left: 'له استخدام واحد', right: 'ألف استخدام' },
      { left: 'يشغل مساحة كبيرة', right: 'لا يكاد يُرى' },
    ],
  },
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

/** Replacement spectrum within the same category; keeps current + new marked used. */
export function pickAlternativeCategorySpectrum(categoryId, usedForCategory, currentIndex) {
  const def = CATEGORY_DEFS[categoryId]
  if (!def?.spectrums?.length) {
    throw new Error('فئة غير معروفة')
  }
  const spectrums = def.spectrums
  const current = Number(currentIndex)
  let pool = { ...(usedForCategory ?? {}), [current]: true }
  let used = new Set(Object.keys(pool).map(Number))
  let available = spectrums.map((_, i) => i).filter((i) => !used.has(i))

  if (available.length === 0) {
    pool = { [current]: true }
    available = spectrums.map((_, i) => i).filter((i) => i !== current)
  }

  if (available.length === 0) {
    throw new Error('لا توجد كلمات بديلة في هذه الفئة')
  }

  const index = available[Math.floor(Math.random() * available.length)]
  return {
    index,
    spectrum: spectrums[index],
    usedForCategory: { ...pool, [index]: true },
  }
}