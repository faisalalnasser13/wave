export default function CategoryBanner({ label, theme }) {
  if (!label) return null

  const bannerClass =
    theme?.categoryBanner ||
    'border-violet-300 bg-violet-100 text-violet-950'

  return (
    <section
      className={`rounded-xl border-2 px-4 py-4 text-center shadow-sm ${bannerClass}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide opacity-80">جولة الفئة</p>
      <p className="mt-1 text-2xl font-bold">الفئة: {label}</p>
      <p className="mt-2 text-sm opacity-90">
        التلميح يجب أن يكون كلمة واحدة من هذه الفئة
      </p>
    </section>
  )
}
