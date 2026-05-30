import { useEffect, useState } from 'react'
import { useCountdown } from '../hooks/usePhaseTimer'

export function PhaseCountdown({ phaseEndsAt, label }) {
  const { remainingSec, expired } = useCountdown(phaseEndsAt)

  if (!phaseEndsAt) return null

  return (
    <div className="flex flex-col items-center gap-1">
      {label && <span className="text-sm text-neutral-600">{label}</span>}
      <span
        className={`text-3xl font-bold tabular-nums ${expired ? 'text-red-600' : 'text-violet-700'}`}
      >
        {expired ? '0' : remainingSec}
      </span>
    </div>
  )
}

export function CaptainClueInput({ initialClue, onSave, onDone, busy }) {
  const [clue, setClue] = useState(initialClue ?? '')

  useEffect(() => {
    setClue(initialClue ?? '')
  }, [initialClue])

  useEffect(() => {
    const id = setTimeout(() => {
      if (clue !== (initialClue ?? '')) {
        onSave(clue)
      }
    }, 350)
    return () => clearTimeout(id)
  }, [clue, initialClue, onSave])

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium text-neutral-700">تلميحك (كلمة واحدة)</span>
        <input
          className="min-h-14 w-full rounded-xl border border-neutral-300 bg-white px-4 text-lg outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-200"
          value={clue}
          onChange={(e) => setClue(e.target.value)}
          placeholder="مثال: ثلج"
          maxLength={40}
          autoComplete="off"
        />
      </label>
      <button
        type="button"
        className="min-h-14 w-full rounded-xl bg-violet-600 px-6 text-lg font-semibold text-white transition hover:bg-violet-700 active:scale-[0.98] disabled:opacity-50"
        onClick={() => onDone(clue)}
        disabled={busy || !clue.trim()}
      >
        انتهيت
      </button>
    </div>
  )
}

export function ClueDisplay({ clue }) {
  if (!clue?.trim()) return null

  return (
    <div className="rounded-xl bg-amber-50 px-4 py-4 text-center">
      <p className="text-sm text-amber-800">التلميح</p>
      <p className="mt-1 text-2xl font-bold text-amber-950">{clue}</p>
    </div>
  )
}
