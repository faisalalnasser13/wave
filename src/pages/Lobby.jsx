import LobbyBoard from '../components/LobbyBoard'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { APP_NAME } from '../appName'
import VersionNotice from '../components/VersionNotice'
import { Button, PageShell, TextInput } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { useRoomPresence } from '../hooks/useRoomPresence'
import { useVersionCheck } from '../hooks/useVersionCheck'
import {
  getRoomTimers,
  getTargetScore,
  joinGame,
  randomizeLobbyTeams,
  setLobbySettings,
  setPlayerTeam,
  startGame,
  subscribeToRoom,
} from '../lib/game'
import { isValidRoomCode, normalizeRoomCode } from '../lib/roomCode'
import { getSavedPlayerName, rememberPlayerName } from '../lib/playerName'

export default function Lobby() {
  const { code: rawCode } = useParams()
  const code = normalizeRoomCode(rawCode ?? '')
  const { user, authReady } = useAuth()
  const [guestName, setGuestName] = useState(() => getSavedPlayerName() ?? '')
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [roomLoaded, setRoomLoaded] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const autoJoin = useRef(null)
  const [joining, setJoining] = useState(false)

  useEffect(() => {
    if (!isValidRoomCode(code)) {
      navigate('/', { replace: true })
    }
  }, [code, navigate])

  useEffect(() => {
    setRoomLoaded(false)
    const unsubscribe = subscribeToRoom(
      code,
      (data) => {
        setRoomLoaded(true)
        setRoom(data)
      },
      (err) => setError(err.message),
    )
    return unsubscribe
  }, [code])

  const players = useMemo(() => {
    if (!room?.players) return []
    return Object.entries(room.players).map(([id, player]) => ({ id, ...player }))
  }, [room])

  const me = players.find((p) => p.id === user.uid)
  useRoomPresence(code, user.uid, room)
  const isHost = me?.isHost === true
  const teamACount = players.filter((p) => p.team === 'a').length
  const teamBCount = players.filter((p) => p.team === 'b').length
  const canStart = teamACount >= 1 && teamBCount >= 1
  const inGame = room?.status === 'playing' || room?.status === 'finished'
  const timers = getRoomTimers(room)
  const targetScore = getTargetScore(room)
  const versionState = useVersionCheck(room)

  useEffect(() => {
    if (inGame && me?.team) {
      navigate(`/game/${code}`, { replace: true })
    }
  }, [inGame, me?.team, code, navigate])

  useEffect(() => {
    if (!authReady || !user?.uid || !room || me || joining || room.status === 'finished') return
    const key = code + ':' + user.uid
    if (autoJoin.current === key) return

    const savedName = getSavedPlayerName()
    if (!savedName) return
    autoJoin.current = key

    setJoining(true)
    joinGame(code, user.uid, savedName)
      .catch((err) => setError(err.message))
      .finally(() => setJoining(false))
  }, [authReady, user?.uid, room, me, joining, code])

  async function handleGuestJoin(e) {
    e.preventDefault()
    const trimmed = guestName.trim()
    if (!trimmed || !user?.uid) return
    setJoining(true)
    setError(null)
    rememberPlayerName(trimmed)
    try {
      await joinGame(code, user.uid, trimmed)
    } catch (err) {
      setError(err.message)
    } finally {
      setJoining(false)
    }
  }

  async function pickTeam(team) {
    if (busy || team === me?.team) return
    setBusy(true)
    setError(null)
    try {
      await setPlayerTeam(code, user.uid, team)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleSettingsChange = useCallback(
    async ({ timers: nextTimers, targetScore: nextTargetScore }) => {
      if (!isHost) return
      setError(null)
      try {
        await setLobbySettings(code, user.uid, {
          timers: nextTimers,
          targetScore: nextTargetScore,
        })
      } catch (err) {
        setError(err.message)
      }
    },
    [isHost, code, user.uid],
  )

  async function handleRandomizeTeams() {
    if (!isHost || players.length < 2) return
    setBusy(true)
    setError(null)
    try {
      await randomizeLobbyTeams(code, user.uid)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleStart() {
    if (!isHost || !canStart) return
    setBusy(true)
    setError(null)
    try {
      await startGame(code)
      navigate(`/game/${code}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!authReady || !roomLoaded || (joining && !me)) {
    return (
      <PageShell title={APP_NAME} subtitle={`رمز الغرفة: ${code}`}>
        <p className="text-center text-neutral-500">جاري التحميل...</p>
      </PageShell>
    )
  }

  if (!room) {
    return (
      <PageShell title={APP_NAME} subtitle={`رمز الغرفة: ${code}`}>
        <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-red-700">
          الغرفة غير موجودة — تحقق من الرمز
        </p>
        <Button variant="secondary" onClick={() => navigate('/')}>
          العودة للرئيسية
        </Button>
      </PageShell>
    )
  }

  if (room.status === 'finished' && !me?.team) {
    return <PageShell title={APP_NAME} subtitle={'رمز الغرفة: ' + code}>
      <p role="status">انتهت اللعبة · بانتظار المضيف لبدء لعبة جديدة</p>
      <Button variant="secondary" onClick={() => navigate('/')}>العودة للرئيسية</Button>
    </PageShell>
  }

  if (!me) {
    return (
      <PageShell title={APP_NAME} subtitle={`رمز الغرفة: ${code}`}>
        <p className="text-center text-neutral-600">أدخل اسمك للانضمام إلى الغرفة</p>
        <form className="flex flex-col gap-4" onSubmit={handleGuestJoin}>
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-neutral-700">اسمك</span>
            <TextInput
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="مثال: سعد بن صالح"
              maxLength={20}
              autoComplete="nickname"
            />
          </label>
          <Button type="submit" disabled={joining || !guestName.trim()}>
            {joining ? 'جاري الانضمام…' : 'انضمام للغرفة'}
          </Button>
        </form>
        <Button variant="secondary" onClick={() => navigate('/')}>
          العودة للرئيسية
        </Button>
        {error && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-red-700">{error}</p>
        )}
      </PageShell>
    )
  }

  return (
    <LobbyBoard
      code={code}
      room={room}
      me={me}
      players={players}
      timers={timers}
      targetScore={targetScore}
      busy={busy}
      error={error}
      onPick={pickTeam}
      onShuffle={handleRandomizeTeams}
      onSettings={handleSettingsChange}
      onStart={handleStart}
    >
      <VersionNotice versionState={versionState} />
    </LobbyBoard>
  )
}
