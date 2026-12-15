import { useEffect } from 'react'
import { onValue, ref } from 'firebase/database'
import { db } from '../firebase'
import { validPair } from '../lib/teamNames'
import { PRESENCE_GRACE_MS, ensureTeamNames, reconcileRoom, registerPlayerPresence, touchPlayerPresence } from '../lib/game'

/** Graceful presence: survive brief mobile background disconnects. */
export function useRoomPresence(code, userId, room) {
  const joined = Boolean(room?.players?.[userId])
  const needsPair = room?.players?.[userId]?.isHost && !validPair(room.teamNames)

  useEffect(() => {
    if (!code || !needsPair) return
    const repair = () => ensureTeamNames(code, userId).catch(() => {})
    repair()
    const retry = setInterval(repair, 5000)
    return () => clearInterval(retry)
  }, [code, userId, needsPair])

  useEffect(() => {
    if (!code || !userId || !joined) return undefined
    return onValue(ref(db, '.info/connected'), snap => {
      if (snap.val()) registerPlayerPresence(code, userId)
    })
  }, [code, userId, joined])

  useEffect(() => {
    if (!code || !userId || !joined) return undefined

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
  }, [code, userId, joined])

  useEffect(() => {
    if (!code || !userId || !joined) return undefined
    if (document.visibilityState !== 'visible') return undefined

    touchPlayerPresence(code, userId)
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') {
        touchPlayerPresence(code, userId)
      }
    }, 45_000)

    return () => clearInterval(id)
  }, [code, userId, joined])

  const roster = Object.entries(room?.players ?? {}).map(([id,p]) =>
    [id,p.team,p.isHost,p.connected === false ? p.lastSeen : 'online'].join(':')).sort().join(',')
  const expires = Math.min(...Object.values(room?.players ?? {})
    .filter(p => p.connected === false && p.lastSeen != null)
    .map(p => p.lastSeen + PRESENCE_GRACE_MS))
  useEffect(() => {
    if (!joined || !code || !roster) return
    const reconcile = () => reconcileRoom(code).catch(() => {})
    const timer = setTimeout(reconcile, 400)
    const cleanup = Number.isFinite(expires) && expires > Date.now()
      ? setTimeout(reconcile, expires - Date.now() + 100) : null
    return () => { clearTimeout(timer); clearTimeout(cleanup) }
  }, [joined, code, roster, expires])
}
