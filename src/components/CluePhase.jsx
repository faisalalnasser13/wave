import { useState } from 'react'
import { DEFAULT_THEME } from '../categoryThemes'

export function CaptainClueInput({
  onSubmit,
  busy,
  theme = DEFAULT_THEME,
  categoryLabel = null,
  cluePlaceholder = null,
}) {
  const [clue, setClue] = useState('')
  const placeholder = cluePlaceholder ?? 'مثال: ثلج'
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium text-neutral-700">
          {categoryLabel ? `تلميح · ${categoryLabel}` : 'تلميح'}
        </span>
        <input
          className={`min-h-14 w-full rounded-xl border border-neutral-300 bg-white px-4 text-lg outline-none focus:ring-2 ${theme.inputFocus}`}
          value={clue}
          onChange={(e) => setClue(e.target.value)}
          placeholder={placeholder}
          maxLength={40}
          autoComplete="off"
        />
      </label>
      <button
        type="button"
        className={`min-h-14 w-full rounded-xl px-6 text-lg font-semibold transition active:scale-[0.98] disabled:opacity-50 ${theme.primaryBtn}`}
        onClick={() => onSubmit(clue)}
        disabled={busy || !clue.trim()}
      >
        انتهيت
      </button>
    </div>
  )
}

export function ClueDisplay({ clue, visible, theme = DEFAULT_THEME }) {
  if (!visible || !clue?.trim()) return null

  return (
    <div className={`rounded-xl px-4 py-5 text-center ${theme.clueBanner}`}>
      <p className="text-3xl font-bold leading-snug">{clue}</p>
    </div>
  )
}
