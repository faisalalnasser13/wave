import { BUILD_INFO } from '../buildInfo'

const btn =
  'min-h-14 w-full rounded-xl px-6 text-lg font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100'
const input =
  'min-h-14 w-full rounded-xl border border-neutral-300 bg-white px-4 text-lg outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-200'

export function Button({ variant = 'primary', className = '', ...props }) {
  const styles =
    variant === 'primary'
      ? 'bg-violet-600 text-white hover:bg-violet-700'
      : variant === 'secondary'
        ? 'border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50'
        : variant === 'teamA'
          ? 'border-2 border-sky-500 bg-sky-50 text-sky-800'
          : variant === 'teamB'
            ? 'border-2 border-rose-500 bg-rose-50 text-rose-800'
            : ''

  return (
    <button type="button" className={`${btn} ${styles} ${className}`} {...props} />
  )
}

export function TextInput({ className = '', ...props }) {
  return <input className={`${input} ${className}`} {...props} />
}

export function PageShell({
  children,
  title,
  subtitle,
  themeClassName = '',
  titleClassName = 'text-violet-700',
  subtitleClassName = 'text-neutral-600',
}) {
  return (
    <main className={`mx-auto flex min-h-screen max-w-md flex-col gap-6 p-6 ${themeClassName}`}>
      <header className="pt-4 text-center">
        <h1 className={`text-3xl font-bold ${titleClassName}`}>{title}</h1>
        {subtitle && <p className={`mt-2 ${subtitleClassName}`}>{subtitle}</p>}
      </header>
      {children}
      <footer className="pb-2 text-center text-[11px] text-neutral-400" dir="ltr">
        v{BUILD_INFO.version}
      </footer>
    </main>
  )
}
