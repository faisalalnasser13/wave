import { useCallback, useEffect, useRef, useState } from 'react'
import { TextInput } from './ui'
import { DEFAULT_TARGET_SCORE } from '../lib/scoring'
import { DEFAULT_TIMERS } from '../lib/timers'

function snapshotFromServer(timers, targetScore) {
  return {
    timers: timers ?? DEFAULT_TIMERS,
    targetScore: targetScore ?? DEFAULT_TARGET_SCORE,
  }
}

function isCompleteTimerValue(value) {
  if (value === '' || value === '-') return false
  const n = Number(value)
  return Number.isFinite(n) && n >= 10 && n <= 300
}

function isCompleteTargetValue(value) {
  if (value === '') return false
  const n = Number(value)
  return Number.isFinite(n) && n >= 3 && n <= 50
}

function isCompleteLocal(local) {
  return (
    isCompleteTimerValue(local.timers.clueSec) &&
    isCompleteTimerValue(local.timers.guessSec) &&
    isCompleteTargetValue(local.targetScore)
  )
}

function normalizedPayload(local) {
  return {
    timers: {
      clueSec: Math.round(Number(local.timers.clueSec)),
      guessSec: Math.round(Number(local.timers.guessSec)),
    },
    targetScore: Math.round(Number(local.targetScore)),
  }
}

function matchesServer(local, timers, targetScore) {
  const server = snapshotFromServer(timers, targetScore)
  const payload = normalizedPayload(local)
  return (
    payload.timers.clueSec === server.timers.clueSec &&
    payload.timers.guessSec === server.timers.guessSec &&
    payload.targetScore === server.targetScore
  )
}

export default function TimerSettings({ timers, targetScore, readOnly, onChange }) {
  const [local, setLocal] = useState(() => snapshotFromServer(timers, targetScore))
  const dirtyRef = useRef(false)
  const pendingSaveRef = useRef(null)

  useEffect(() => {
    const server = snapshotFromServer(timers, targetScore)

    if (pendingSaveRef.current) {
      const pending = pendingSaveRef.current
      if (
        pending.timers.clueSec === server.timers.clueSec &&
        pending.timers.guessSec === server.timers.guessSec &&
        pending.targetScore === server.targetScore
      ) {
        pendingSaveRef.current = null
        dirtyRef.current = false
      }
    }

    if (!dirtyRef.current) {
      setLocal(server)
    }
  }, [timers, targetScore])

  const commit = useCallback(
    (nextLocal) => {
      if (readOnly || !onChange || !isCompleteLocal(nextLocal)) return
      if (matchesServer(nextLocal, timers, targetScore)) return

      const payload = normalizedPayload(nextLocal)
      pendingSaveRef.current = payload
      dirtyRef.current = true
      onChange(payload)
    },
    [readOnly, onChange, timers, targetScore],
  )

  useEffect(() => {
    if (readOnly || !onChange || !isCompleteLocal(local)) return undefined
    if (matchesServer(local, timers, targetScore)) return undefined

    const id = setTimeout(() => commit(local), 600)
    return () => clearTimeout(id)
  }, [local, readOnly, onChange, timers, targetScore, commit])

  function markDirty(updater) {
    dirtyRef.current = true
    setLocal(updater)
  }

  function updateTimer(key, value) {
    markDirty((prev) => ({
      ...prev,
      timers: { ...prev.timers, [key]: value },
    }))
  }

  function handleBlur() {
    if (!isCompleteLocal(local)) {
      setLocal(snapshotFromServer(timers, targetScore))
      dirtyRef.current = false
      return
    }
    commit(local)
  }

  if (readOnly) {
    const view = snapshotFromServer(timers, targetScore)
    return (
      <section className="rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="mb-3 text-lg font-semibold text-neutral-800">إعدادات اللعبة</h2>
        <ul className="grid grid-cols-2 gap-3 text-center text-sm">
          <li className="rounded-lg bg-neutral-50 py-3">
            <p className="text-neutral-500">التلميح (ث)</p>
            <p className="text-lg font-bold">{view.timers.clueSec}</p>
          </li>
          <li className="rounded-lg bg-neutral-50 py-3">
            <p className="text-neutral-500">التخمين والرهان (ث)</p>
            <p className="text-lg font-bold">{view.timers.guessSec}</p>
          </li>
          <li className="col-span-2 rounded-lg bg-violet-50 py-3">
            <p className="text-neutral-500">نقاط الفوز</p>
            <p className="text-lg font-bold text-violet-800">{view.targetScore}</p>
          </li>
        </ul>
      </section>
    )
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
            inputMode="numeric"
            value={local.timers.clueSec}
            onChange={(e) => updateTimer('clueSec', e.target.value)}
            onBlur={handleBlur}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-neutral-600">التخمين والرهان (ث)</span>
          <TextInput
            type="number"
            min={10}
            max={300}
            inputMode="numeric"
            value={local.timers.guessSec}
            onChange={(e) => updateTimer('guessSec', e.target.value)}
            onBlur={handleBlur}
          />
        </label>
        <label className="col-span-2 flex flex-col gap-1">
          <span className="text-sm text-neutral-600">نقاط الفوز</span>
          <TextInput
            type="number"
            min={3}
            max={50}
            inputMode="numeric"
            value={local.targetScore}
            onChange={(e) =>
              markDirty((prev) => ({ ...prev, targetScore: e.target.value }))
            }
            onBlur={handleBlur}
          />
        </label>
      </div>
    </section>
  )
}
