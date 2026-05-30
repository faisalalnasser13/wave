import { useEffect, useRef, useState } from 'react'
import { beginGuessing, finalizeGuess, skipClueToNextTeam } from '../lib/game'

export function useCountdown(phaseEndsAt) {
  const [remainingMs, setRemainingMs] = useState(0)

  useEffect(() => {
    if (!phaseEndsAt) {
      setRemainingMs(0)
      return undefined
    }

    const tick = () => {
      setRemainingMs(Math.max(0, phaseEndsAt - Date.now()))
    }

    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [phaseEndsAt])

  return {
    remainingMs,
    remainingSec: Math.ceil(remainingMs / 1000),
    expired: phaseEndsAt != null && remainingMs <= 0,
  }
}

export function useHostCluePhase(code, room, isHost) {
  const roomRef = useRef(room)
  const advancingRef = useRef(false)

  roomRef.current = room

  useEffect(() => {
    advancingRef.current = false
  }, [room?.round?.phase, room?.round?.spectrumIndex, room?.round?.clueFinished])

  useEffect(() => {
    if (!isHost) return undefined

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
            await skipClueToNextTeam(code, current)
          }
        } catch {
          advancingRef.current = false
        }
      }
    }, 500)

    return () => clearInterval(id)
  }, [isHost, code])
}

export function useHostGuessingPhase(code, room, isHost) {
  const roomRef = useRef(room)
  const advancingRef = useRef(false)

  roomRef.current = room

  useEffect(() => {
    advancingRef.current = false
  }, [room?.round?.phase, room?.round?.submitRequested, room?.round?.phaseEndsAt])

  useEffect(() => {
    if (!isHost) return undefined

    const id = setInterval(async () => {
      const current = roomRef.current
      const round = current?.round
      if (!round || round.phase !== 'guessing' || advancingRef.current) return

      const now = Date.now()

      if (round.submitRequested) {
        advancingRef.current = true
        try {
          await finalizeGuess(code, current)
        } catch {
          advancingRef.current = false
        }
        return
      }

      if (round.phaseEndsAt && now >= round.phaseEndsAt) {
        advancingRef.current = true
        try {
          await finalizeGuess(code, current)
        } catch {
          advancingRef.current = false
        }
      }
    }, 500)

    return () => clearInterval(id)
  }, [isHost, code])
}
