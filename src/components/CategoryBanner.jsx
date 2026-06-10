export default function CategoryBanner({ label, theme }) {
  if (!label) return null

  const bannerClass =
    theme?.categoryBanner ||
    'border-violet-300 bg-violet-100 text-violet-950'

  return (
    <p className={`rounded-xl border-2 px-4 py-3 text-center text-2xl font-bold ${bannerClass}`}>
      {label}
    </p>
  )
}
