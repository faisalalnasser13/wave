import { useEffect, useState } from 'react'
import { TextInput } from './ui'
import { DEFAULT_TIMERS } from '../lib/timers'

export default function TimerSettings({ timers, readOnly, onSave, busy }) {
  const [local, setLocal] = useState(timers ?? DEFAULT_TIMERS)

  useEffect(() => {
    setLocal(timers ?? DEFAULT_TIMERS)
  }, [timers])

  if (readOnly) {
    return (
      <section className="rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="mb-3 text-lg font-semibold text-neutral-800">مدة المراحل (ثانية)</h2>
        <ul className="grid grid-cols-2 gap-2 text-center text-sm sm:grid-cols-4">
          <li className="rounded-lg bg-neutral-50 py-2">
            <p className="text-neutral-500">التلميح</p>
            <p className="text-lg font-bold">{local.clueSec}</p>
          </li>
          <li className="rounded-lg bg-neutral-50 py-2">
            <p className="text-neutral-500">التخمين</p>
            <p className="text-lg font-bold">{local.guessSec}</p>
          </li>
          <li className="rounded-lg bg-neutral-50 py-2">
            <p className="text-neutral-500">الرهان</p>
            <p className="text-lg font-bold">{local.betSec}</p>
          </li>
          <li className="rounded-lg bg-neutral-50 py-2">
            <p className="text-neutral-500">الكشف</p>
            <p className="text-lg font-bold">{local.revealSec}</p>
          </li>
        </ul>
      </section>
    )
  }

  function update(key, value) {
    setLocal((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-neutral-800">مدة المراحل (ثانية)</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-neutral-600">التلميح</span>
          <TextInput
            type="number"
            min={10}
            max={300}
            value={local.clueSec}
            onChange={(e) => update('clueSec', e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-neutral-600">التخمين</span>
          <TextInput
            type="number"
            min={10}
            max={300}
            value={local.guessSec}
            onChange={(e) => update('guessSec', e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-neutral-600">الرهان</span>
          <TextInput
            type="number"
            min={10}
            max={300}
            value={local.betSec}
            onChange={(e) => update('betSec', e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-neutral-600">الكشف</span>
          <TextInput
            type="number"
            min={10}
            max={300}
            value={local.revealSec}
            onChange={(e) => update('revealSec', e.target.value)}
          />
        </label>
      </div>
      <button
        type="button"
        className="min-h-12 rounded-xl border border-violet-300 bg-violet-50 text-base font-semibold text-violet-800 transition hover:bg-violet-100 disabled:opacity-50"
        onClick={() => onSave(local)}
        disabled={busy}
      >
        حفظ الإعدادات
      </button>
    </section>
  )
}
