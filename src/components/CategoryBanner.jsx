export default function CategoryBanner({ label, icon, theme }) {
  if (!label) return null

  const bannerClass =
    theme?.categoryBanner ||
    'border-violet-300 bg-violet-100 text-violet-950'

  return (
    <p
      className={`rounded-xl border-4 px-4 py-4 text-center text-3xl font-black tracking-tight ${bannerClass}`}
    >
      {icon ? `${icon} ` : ''}
      {label}
    </p>
  )
}
