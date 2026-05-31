import { useEffect, useRef, useState } from 'react'
import {
  beginGuessing,
  finalizeClueOnTimeout,
  finalizeGuessOnTimeout,
  shouldRunHostTimers,
} from '../lib/game'

export function useCountdown(phaseEndsAt) {
  const [remainingMs, setRemainingMs] = useState(0)
  const endsAtRef = useRef(phaseEndsAt)
  endsAtRef.current = phaseEndsAt

  useEffect(() => {
    if (!phaseEndsAt) {
      setRemainingMs(0)
      return undefined
    }

    let frame = 0
    const tick = () => {
      const end = endsAtRef.current
      if (!end) return
      setRemainingMs(Math.max(0, end - Date.now()))
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phaseEndsAt])

  return {
    remainingMs,
    remainingSec: Math.ceil(remainingMs / 1000),
    expired: phaseEndsAt != null && remainingMs <= 0,
  }
}

export function useHostCluePhase(code, room, userId) {
  const roomRef = useRef(room)
  const advancingRef = useRef(false)

  roomRef.current = room
  const runHost = room && userId ? shouldRunHostTimers(room, userId) : false

  useEffect(() => {
    advancingRef.current = false
  }, [room?.round?.phase, room?.round?.spectrumIndex, room?.round?.clueFinished])

  useEffect(() => {
    if (!runHost) return undefined

    const id = setInterval(async () => {
      const current = roomRef.current
      const round = current?.round
      if (!round || round.phase !== 'clue' || advancingRef.current) return

      const now = Date.now()

      if (round.clueFinished) {
        advancingRef.current = true
        try {
          await beginGuessing(code, current)
        } catch {
          advancingRef.current = false
        }
        return
      }

      if (round.phaseEndsAt && now >= round.phaseEndsAt) {
        advancingRef.current = true
        try {
          if (round.clue?.trim()) {
            await beginGuessing(code, current)
          } else {
            await finalizeClueOnTimeout(code, current)
          }
        } catch {
          advancingRef.current = false
        }
      }
    }, 500)

    return () => clearInterval(id)
  }, [runHost, code])
}

export function useHostGuessingPhase(code, room, userId) {
  const roomRef = useRef(room)
  const advancingRef = useRef(false)

  roomRef.current = room
  const runHost = room && userId ? shouldRunHostTimers(room, userId) : false

  useEffect(() => {
    advancingRef.current = false
  }, [room?.round?.phase, room?.round?.phaseEndsAt, room?.round?.guess])

  useEffect(() => {
    if (!runHost) return undefined

    const id = setInterval(async () => {
      const current = roomRef.current
      const round = current?.round
      if (!round || round.phase !== 'guessing' || advancingRef.current) return

      const now = Date.now()

      if (round.phaseEndsAt && now >= round.phaseEndsAt && round.guess == null) {
        advancingRef.current = true
        try {
          await finalizeGuessOnTimeout(code, current)
        } catch {
          advancingRef.current = false
        }
      }
    }, 500)

    return () => clearInterval(id)
  }, [runHost, code])
}
