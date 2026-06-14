import { useEffect, useRef, useState } from 'react'
import {
  lightningBothTeamsLocked,
  lightningCluesReady,
  isLightningRound,
} from '../lightningRound'
import {
  beginGuessing,
  beginLightningGuessing,
  beginLightningReveal,
  finalizeClueOnTimeout,
  finalizeLightningClueOnTimeout,
  finalizeAverageGuessWhenReady,
  finalizeGuessOnTimeout,
  finalizeLightningGuessOnTimeout,
  shouldRunHostTimers,
} from '../lib/game'

export function useCountdown(phaseEndsAt, phaseReadyAt) {
  const [remainingMs, setRemainingMs] = useState(0)
  const endsAtRef = useRef(phaseEndsAt)
  const readyAtRef = useRef(phaseReadyAt)
  endsAtRef.current = phaseEndsAt
  readyAtRef.current = phaseReadyAt

  useEffect(() => {
    if (!phaseEndsAt) {
      setRemainingMs(0)
      return undefined
    }

    let frame = 0
    const tick = () => {
      const end = endsAtRef.current
      if (!end) return
      const now = Date.now()
      const ready = readyAtRef.current ?? end
      if (now < ready) {
        setRemainingMs(end - ready)
      } else {
        setRemainingMs(Math.max(0, end - now))
      }
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phaseEndsAt, phaseReadyAt])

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

      if (isLightningRound(round)) {
        if (lightningCluesReady(round)) {
          advancingRef.current = true
          try {
            await beginLightningGuessing(code)
          } catch {
            advancingRef.current = false
          }
          return
        }

        if (round.phaseEndsAt && now >= round.phaseEndsAt) {
          advancingRef.current = true
          try {
            await finalizeLightningClueOnTimeout(code)
          } catch {
            advancingRef.current = false
          }
        }
        return
      }

      if (round.clueFinished) {
        advancingRef.current = true
        try {
          await beginGuessing(code)
        } catch {
          advancingRef.current = false
        }
        return
      }

      if (round.phaseEndsAt && now >= round.phaseEndsAt) {
        advancingRef.current = true
        try {
          if (round.clue?.trim()) {
            await beginGuessing(code)
          } else {
            await finalizeClueOnTimeout(code)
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
  }, [
    room?.round?.phase,
    room?.round?.phaseEndsAt,
    room?.round?.guess,
    room?.round?.guessSubmissions,
    room?.round?.teamGuesses,
    room?.round?.teamGuessSubmissions,
  ])

  useEffect(() => {
    if (!runHost) return undefined

    const id = setInterval(async () => {
      const current = roomRef.current
      const round = current?.round
      if (!round || round.phase !== 'guessing' || advancingRef.current) return

      const now = Date.now()

      if (isLightningRound(round)) {
        if (lightningBothTeamsLocked(round)) {
          advancingRef.current = true
          try {
            await beginLightningReveal(code)
          } catch {
            advancingRef.current = false
          }
          return
        }

        if (round.phaseEndsAt && now >= round.phaseEndsAt) {
          advancingRef.current = true
          try {
            await finalizeLightningGuessOnTimeout(code)
          } catch {
            advancingRef.current = false
          }
        }
        return
      }

      if (round.guess == null) {
        await finalizeAverageGuessWhenReady(code).catch(() => {})
      }

      if (round.phaseEndsAt && now >= round.phaseEndsAt && round.guess == null) {
        advancingRef.current = true
        try {
          await finalizeGuessOnTimeout(code)
        } catch {
          advancingRef.current = false
        }
      }
    }, 500)

    return () => clearInterval(id)
  }, [runHost, code])
}
