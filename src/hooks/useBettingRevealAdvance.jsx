import { useEffect, useRef } from 'react'
import { shouldRunHostTimers, tryBeginReveal, tryStartNextRound } from '../lib/game'

/**
 * Host-only: advance betting → reveal when bet locked or timer expires.
 *
 * Only the host (or its lowest-uid failover) runs the transition, via a
 * targeted update, so clients never contend; a re-entry guard prevents the
 * non-atomic get+update from running twice and double-counting scores.
 */
export function useBettingAdvance(code, room, userId) {
  const roomRef = useRef(room)
  roomRef.current = room
  const advancingRef = useRef(false)
  const runHost = room && userId ? shouldRunHostTimers(room, userId) : false

  useEffect(() => {
    advancingRef.current = false
  }, [room?.round?.phase, room?.round?.roundSeq])

  useEffect(() => {
    if (!runHost) return undefined
    const round = room?.round
    if (!round || round.phase !== 'betting') return undefined

    const tick = async () => {
      if (advancingRef.current) return
      const current = roomRef.current?.round
      if (!current || current.phase !== 'betting') return
      const expired = current.phaseEndsAt != null && Date.now() >= current.phaseEndsAt
      if (!current.betLocked && !expired) return

      advancingRef.current = true
      try {
        await tryBeginReveal(code)
      } catch {
        advancingRef.current = false
      }
    }

    tick()
    const id = setInterval(tick, 400)
    return () => clearInterval(id)
  }, [runHost, code, room?.round?.phase, room?.round?.betLocked, room?.round?.phaseEndsAt])
}

/** Host-only: advance reveal → next round once someone requests it. */
export function useRevealAdvance(code, room, userId) {
  const roomRef = useRef(room)
  roomRef.current = room
  const advancingRef = useRef(false)
  const runHost = room && userId ? shouldRunHostTimers(room, userId) : false

  useEffect(() => {
    advancingRef.current = false
  }, [room?.round?.phase, room?.round?.roundSeq, room?.status])

  useEffect(() => {
    if (!runHost) return undefined
    const round = room?.round
    if (!round || round.phase !== 'reveal') return undefined

    const tick = async () => {
      if (advancingRef.current) return
      const current = roomRef.current?.round
      if (!current || current.phase !== 'reveal' || !current.nextRequested) return

      advancingRef.current = true
      try {
        await tryStartNextRound(code)
      } catch {
        advancingRef.current = false
      }
    }

    tick()
    const id = setInterval(tick, 400)
    return () => clearInterval(id)
  }, [runHost, code, room?.round?.phase, room?.round?.nextRequested])
}
