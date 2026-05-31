/** Random display names for team slots a / b (internal ids stay the same). */
export const TEAM_NAME_POOL = [
  'النسور',
  'النمور',
  'الذئاب',
  'الصقور',
  'الأفيال',
  'البرق',
  'النيران',
  'النجوم',
  'الموج',
  'الجبال',
  'البحر',
  'الرمال',
  'الورد',
  'الشمس',
  'القمر',
  'الصبار',
  'الزهور',
  'الصواعق',
  'الأمواج',
  'الحديد',
  'الحمم',
  'الجليد',
  'الرعد',
  'الظلال',
  'الأشواك',
  'اللآلئ',
  'العناقيد',
  'الصخور',
  'الرياح',
  'السحاب',
  'الأقمار',
  'الأشباح',
  'الوحوش',
  'الأساطير',
  'الأبطال',
  'الشجعان',
  'الحكمة',
  'الفكاهة',
  'الدهاء',
  'السرعة',
]

export function randomTeamNames() {
  const pool = [...TEAM_NAME_POOL]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return { a: pool[0], b: pool[1] }
}
