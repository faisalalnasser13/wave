import { useEffect, useState } from 'react'
import { TextInput } from './ui'
import { DEFAULT_TARGET_SCORE } from '../lib/scoring'
import { DEFAULT_TIMERS } from '../lib/timers'

export default function TimerSettings({ timers, targetScore, readOnly, onSave, busy }) {
  const [local, setLocal] = useState({
    timers: timers ?? DEFAULT_TIMERS,
    targetScore: targetScore ?? DEFAULT_TARGET_SCORE,
  })

  useEffect(() => {
    setLocal({
      timers: timers ?? DEFAULT_TIMERS,
      targetScore: targetScore ?? DEFAULT_TARGET_SCORE,
    })
  }, [timers, targetScore])

  if (readOnly) {
    return (
      <section className="rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="mb-3 text-lg font-semibold text-neutral-800">إعدادات اللعبة</h2>
        <ul className="grid grid-cols-2 gap-3 text-center text-sm">
          <li className="rounded-lg bg-neutral-50 py-3">
            <p className="text-neutral-500">التلميح (ث)</p>
            <p className="text-lg font-bold">{local.timers.clueSec}</p>
          </li>
          <li className="rounded-lg bg-neutral-50 py-3">
            <p className="text-neutral-500">التخمين والرهان (ث)</p>
            <p className="text-lg font-bold">{local.timers.guessSec}</p>
          </li>
          <li className="col-span-2 rounded-lg bg-violet-50 py-3">
            <p className="text-neutral-500">نقاط الفوز</p>
            <p className="text-lg font-bold text-violet-800">{local.targetScore}</p>
          </li>
        </ul>
      </section>
    )
  }

  function updateTimer(key, value) {
    setLocal((prev) => ({
      ...prev,
      timers: { ...prev.timers, [key]: value },
    }))
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-neutral-800">إعدادات اللعبة</h2>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-neutral-600">التلميح (ث)</span>
          <TextInput
            type="number"
            min={10}
            max={300}
            value={local.timers.clueSec}
            onChange={(e) => updateTimer('clueSec', e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-neutral-600">التخمين والرهان (ث)</span>
          <TextInput
            type="number"
            min={10}
            max={300}
            value={local.timers.guessSec}
            onChange={(e) => updateTimer('guessSec', e.target.value)}
          />
        </label>
        <label className="col-span-2 flex flex-col gap-1">
          <span className="text-sm text-neutral-600">نقاط الفوز</span>
          <TextInput
            type="number"
            min={3}
            max={50}
            value={local.targetScore}
            onChange={(e) =>
              setLocal((prev) => ({ ...prev, targetScore: e.target.value }))
            }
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
