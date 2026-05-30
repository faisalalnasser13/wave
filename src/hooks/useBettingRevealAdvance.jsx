import { useEffect, useRef } from 'react'
import { tryBeginReveal, tryStartNextRound } from '../lib/game'

/** All clients: advance betting → reveal when bet locked or timer expires. */
export function useBettingAdvance(code, room) {
  const roomRef = useRef(room)
  roomRef.current = room

  useEffect(() => {
    const round = room?.round
    if (!round || round.phase !== 'betting') return undefined

    const tick = () => {
      const current = roomRef.current?.round
      if (!current || current.phase !== 'betting') return
      const expired = current.phaseEndsAt != null && Date.now() >= current.phaseEndsAt
      if (current.betLocked || expired) {
        tryBeginReveal(code)
      }
    }

    const id = setInterval(tick, 400)
    return () => clearInterval(id)
  }, [code, room?.round?.phase, room?.round?.betLocked, room?.round?.phaseEndsAt])
}

/** All clients: advance reveal → next round when continue tapped or timer expires. */
export function useRevealAdvance(code, room) {
  const roomRef = useRef(room)
  roomRef.current = room

  useEffect(() => {
    const round = room?.round
    if (!round || round.phase !== 'reveal') return undefined

    const tick = () => {
      const current = roomRef.current?.round
      if (!current || current.phase !== 'reveal') return
      const expired = current.phaseEndsAt != null && Date.now() >= current.phaseEndsAt
      if (current.nextRequested || expired) {
        tryStartNextRound(code)
      }
    }

    const id = setInterval(tick, 400)
    return () => clearInterval(id)
  }, [code, room?.round?.phase, room?.round?.nextRequested, room?.round?.phaseEndsAt])
}
