import { useEffect, useRef } from 'react'
import { reconcileRoom, registerPlayerPresence, touchPlayerPresence } from '../lib/game'

/** Graceful presence: survive brief mobile background disconnects. */
export function useRoomPresence(code, userId, room) {
  const reconcileTimer = useRef(null)
  const lastPlayerKey = useRef('')

  useEffect(() => {
    if (!code || !userId || !room?.players?.[userId]) return undefined
    registerPlayerPresence(code, userId)
    return undefined
  }, [code, userId, room?.players?.[userId]])

  useEffect(() => {
    if (!code || !userId || !room?.players?.[userId]) return undefined

    function onVisible() {
      if (document.visibilityState === 'visible') {
        registerPlayerPresence(code, userId)
      }
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [code, userId, room?.players?.[userId]])

  useEffect(() => {
    if (!code || !userId || !room?.players?.[userId]) return undefined
    if (document.visibilityState !== 'visible') return undefined

    touchPlayerPresence(code, userId)
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') {
        touchPlayerPresence(code, userId)
      }
    }, 45_000)

    return () => clearInterval(id)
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
