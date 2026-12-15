import { useCallback, useEffect, useRef, useState } from 'react'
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

  const view = readOnly ? snapshotFromServer(timers, targetScore) : local
  const fields = [
    { key: 'clueSec', label: 'التلميح (ث)', value: view.timers.clueSec, min: 10, max: 300 },
    { key: 'guessSec', label: 'التخمين (ث)', value: view.timers.guessSec, min: 10, max: 300 },
    { key: 'targetScore', label: 'نقاط الفوز', value: view.targetScore, min: 3, max: 50 },
  ]

  return (
    <section className="lobby-settings">
      <h2>إعدادات اللعبة</h2>
      {readOnly ? (
        <ul className="lobby-fields">
          {fields.map(field => <li key={field.key}>{field.label}<strong>{field.value}</strong></li>)}
        </ul>
      ) : (
        <div className="lobby-fields">
          {fields.map(({ key, label, value, min, max }) => (
            <label key={key}>
              {label}
              <input type="number" inputMode="numeric" min={min} max={max} value={value}
                onBlur={handleBlur}
                onChange={event => {
                  const next = event.target.value
                  if (key === 'targetScore') markDirty(prev => ({ ...prev, targetScore: next }))
                  else updateTimer(key, next)
                }}
              />
            </label>
          ))}
        </div>
      )}
    </section>
  )
}
