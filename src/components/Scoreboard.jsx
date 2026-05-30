import { SCORING } from '../lib/scoring'

export default function Scoreboard({ scores, large = false }) {
  const scoreClass = large ? 'text-4xl' : 'text-2xl'

  return (
    <section className="rounded-xl border border-neutral-200 bg-white px-6 py-4 shadow-sm">
      <p className="mb-3 text-center text-sm font-medium text-neutral-500">
        لوحة النتائج — أول فريق يصل {SCORING.targetScore}
      </p>
      <div className="flex justify-center gap-12 sm:gap-16">
        <div className="text-center">
          <p className="text-sm text-neutral-500">الفريق أ</p>
          <p className={`${scoreClass} font-bold text-sky-700`}>{scores.a}</p>
        </div>
        <div className="text-center">
          <p className="text-sm text-neutral-500">الفريق ب</p>
          <p className={`${scoreClass} font-bold text-rose-700`}>{scores.b}</p>
        </div>
      </div>
    </section>
  )
}
