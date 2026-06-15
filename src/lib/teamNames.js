/**
 * Curated plural team-name pairs for slots a / b (internal ids stay the same).
 * Each pair is a deliberate contrast — not two random picks from a flat list.
 */
export const TEAM_NAME_PAIRS = [
  { a: 'الأسود', b: 'الفيلة' },
  { a: 'الجبال', b: 'السحاب' },
  { a: 'النمور', b: 'الغزلان' },
  { a: 'الصقور', b: 'الغربان' },
  { a: 'النيران', b: 'الجليد' },
  { a: 'البحار', b: 'الرمال' },
  { a: 'الأمواج', b: 'الصخور' },
  { a: 'الذئاب', b: 'الظباء' },
  { a: 'القروش', b: 'الحيتان' },
  { a: 'الثعالب', b: 'الأرانب' },
  { a: 'الصواعق', b: 'الأمطار' },
  { a: 'النجوم', b: 'الأقمار' },
  { a: 'النحل', b: 'النمل' },
  { a: 'الفراشات', b: 'العناكب' },
  { a: 'الخيول', b: 'الجمال' },
  { a: 'النسور', b: 'الثعابين' },
  { a: 'الدببة', b: 'القرود' },
  { a: 'البوم', b: 'الحمام' },
  { a: 'التماسيح', b: 'الضفادع' },
  { a: 'الزلزال', b: 'الاعصار' },
  { a: 'البطاريق', b: 'الدلافين' },
  { a: 'الزرافات', b: 'الوحوش' },
  { a: 'الصبار', b: 'الزهور' },
  { a: 'الحديد', b: 'السمنت' },
]

export function randomTeamNames() {
  const pair = TEAM_NAME_PAIRS[Math.floor(Math.random() * TEAM_NAME_PAIRS.length)]
  return { a: pair.a, b: pair.b }
}
