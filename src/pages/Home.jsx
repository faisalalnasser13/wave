import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, PageShell, TextInput } from '../components/ui'
import VersionNotice from '../components/VersionNotice'
import { useAuth } from '../hooks/useAuth'
import { useVersionCheck } from '../hooks/useVersionCheck'
import { createGame, joinGame } from '../lib/game'
import { isValidRoomCode, normalizeRoomCode } from '../lib/roomCode'
import { APP_NAME } from '../appName'
import { getSavedPlayerName, rememberPlayerName } from '../lib/playerName'

export default function Home() {
  const { user, authReady } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(() => getSavedPlayerName())
  const [roomCode, setRoomCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const versionState = useVersionCheck(null)

  async function handleCreate() {
    if (!authReady || !user?.uid) return
    setError(null)
    setLoading(true)
    try {
      rememberPlayerName(name)
      const code = await createGame(user.uid, name)
      navigate(`/lobby/${code}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleJoin(e) {
    e.preventDefault()
    if (!authReady || !user?.uid) return
    setError(null)
    setLoading(true)
    try {
      rememberPlayerName(name)
      const normalized = normalizeRoomCode(roomCode)
      if (!isValidRoomCode(normalized)) {
        throw new Error('رمز الغرفة غير صالح (4 أحرف أو أرقام)')
      }
      const code = await joinGame(normalized, user.uid, name)
      navigate(`/lobby/${code}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageShell title={APP_NAME} subtitle="لعبة جماعية بالعربي">
      <VersionNotice versionState={versionState} />

      <section className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-neutral-700">اسمك</span>
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: سعد بن صالح"
            maxLength={20}
            autoComplete="nickname"
          />
        </label>

        <Button onClick={handleCreate} disabled={loading || !authReady || !name.trim()}>
          إنشاء لعبة
        </Button>
      </section>

      <div className="flex items-center gap-3 text-neutral-400">
        <div className="h-px flex-1 bg-neutral-200" />
        <span className="text-sm">أو</span>
        <div className="h-px flex-1 bg-neutral-200" />
      </div>

      <form className="flex flex-col gap-4" onSubmit={handleJoin}>
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-neutral-700">رمز الغرفة</span>
          <TextInput
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="ABCD"
            maxLength={4}
            className="tracking-widest uppercase"
            dir="ltr"
            inputMode="text"
            autoCapitalize="characters"
          />
        </label>

        <Button
          type="submit"
          variant="secondary"
          disabled={
            loading || !authReady || !name.trim() || !isValidRoomCode(normalizeRoomCode(roomCode))
          }
        >
          انضمام
        </Button>
      </form>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-red-700">{error}</p>
      )}
    </PageShell>
  )
}
