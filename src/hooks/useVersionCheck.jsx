import { useEffect, useMemo, useState } from 'react'
import { BUILD_INFO } from '../buildInfo'

const CHECK_INTERVAL_MS = 15_000
const AUTO_RELOAD_MS = 2_500

export function useVersionCheck() {
  const [latest, setLatest] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function check() {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        })
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled && data?.version) {
          setLatest(data)
        }
      } catch {
        // If the version endpoint is temporarily unavailable, keep the current session running.
      }
    }

    check()
    const id = setInterval(check, CHECK_INTERVAL_MS)

    function onFocus() {
      check()
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)

    return () => {
      cancelled = true
      clearInterval(id)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [])

  const updateAvailable = Boolean(latest?.version && latest.version !== BUILD_INFO.version)

  useEffect(() => {
    if (!updateAvailable) return undefined
    const id = setTimeout(() => window.location.reload(), AUTO_RELOAD_MS)
    return () => clearTimeout(id)
  }, [updateAvailable])

  return useMemo(
    () => ({
      current: BUILD_INFO,
      latest,
      updateAvailable,
      forceUpdate: updateAvailable,
      showPrompt: updateAvailable,
      reload: () => window.location.reload(),
    }),
    [latest, updateAvailable],
  )
}
