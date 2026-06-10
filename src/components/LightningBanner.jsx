export default function LightningBanner({ theme }) {
  const bannerClass =
    theme?.lightningBanner ||
    'border-orange-500/60 bg-neutral-800 text-orange-100'

  return (
    <section
      className={`rounded-xl border-2 px-4 py-4 text-center shadow-sm ${bannerClass}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-orange-400">
        جولة خاصة
      </p>
      <p className="mt-1 text-2xl font-bold">جولة البرق</p>
      <p className="mt-2 text-sm opacity-90">
        قائدا الفريقين يعطيان تلميحاً — أول تأكيد لكل فريق يُحتسب — الأقرب للهدف +٢
      </p>
    </section>
  )
}
