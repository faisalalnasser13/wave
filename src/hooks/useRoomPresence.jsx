import { useEffect, useRef } from 'react'
import { reconcileRoom, registerPlayerPresence } from '../lib/game'

/** Remove player on disconnect; reconcile stale roles when roster changes. */
export function useRoomPresence(code, userId, room) {
  const reconcileTimer = useRef(null)
  const lastPlayerKey = useRef('')

  useEffect(() => {
    if (!code || !userId || !room?.players?.[userId]) return undefined
    registerPlayerPresence(code, userId)
    return undefined
  }, [code, userId, room?.players?.[userId]])

  useEffect(() => {
    if (!code || !room?.players) return undefined

    const key = Object.keys(room.players).sort().join(',')
    if (key === lastPlayerKey.current) return undefined
    lastPlayerKey.current = key

    clearTimeout(reconcileTimer.current)
    reconcileTimer.current = setTimeout(() => {
      reconcileRoom(code).catch(() => {})
    }, 400)

    return () => clearTimeout(reconcileTimer.current)
  }, [code, room?.players])
}
