import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import TimerSettings from '../components/TimerSettings'
import { Button, PageShell } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { useRoomPresence } from '../hooks/useRoomPresence'
import {
  getRoomTimers,
  joinGame,
  setPlayerTeam,
  setRoomTimers,
  startGame,
  subscribeToRoom,
  teamDisplay,
} from '../lib/game'
import { isValidRoomCode, normalizeRoomCode } from '../lib/roomCode'
import { getSavedPlayerName } from '../lib/playerName'

function teamLabel(team) {
  return team ? teamDisplay(team) : 'بدون فريق'
}

export default function Lobby() {
  const { code: rawCode } = useParams()
  const code = normalizeRoomCode(rawCode ?? '')
  const { user } = useAuth()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [roomLoaded, setRoomLoaded] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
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
  const inLobby = room?.status === 'lobby'
  const inGame = room?.status === 'playing'
  const needsTeam = Boolean(me && !me.team)
  const canPickTeam = inLobby || (inGame && needsTeam)
  const timers = getRoomTimers(room)

  useEffect(() => {
    if (inGame && me?.team) {
      navigate(`/game/${code}`, { replace: true })
    }
  }, [inGame, me?.team, code, navigate])

  useEffect(() => {
    if (!room || me || joining) return

    const savedName = getSavedPlayerName()
    if (!savedName) return

    setJoining(true)
    joinGame(code, user.uid, savedName)
      .catch((err) => setError(err.message))
      .finally(() => setJoining(false))
  }, [room, me, joining, code, user.uid])

  async function pickTeam(team) {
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

  async function handleSaveTimers(nextTimers) {
    if (!isHost) return
    setBusy(true)
    setError(null)
    try {
      await setRoomTimers(code, nextTimers)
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
      await startGame(code, players, timers)
      navigate(`/game/${code}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!roomLoaded || joining) {
    return (
      <PageShell title="الردهة" subtitle={`رمز الغرفة: ${code}`}>
        <p className="text-center text-neutral-500">جاري التحميل...</p>
      </PageShell>
    )
  }

  if (!room) {
    return (
      <PageShell title="الردهة" subtitle={`رمز الغرفة: ${code}`}>
        <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-red-700">
          الغرفة غير موجودة — تحقق من الرمز
        </p>
        <Button variant="secondary" onClick={() => navigate('/')}>
          العودة للرئيسية
        </Button>
      </PageShell>
    )
  }

  if (!me) {
    return (
      <PageShell title="الردهة" subtitle={`رمز الغرفة: ${code}`}>
        <p className="text-center text-neutral-600">
          لم تنضم بعد. ارجع للصفحة الرئيسية وأدخل اسمك ورمز الغرفة.
        </p>
        <Button variant="secondary" onClick={() => navigate('/')}>
          العودة للرئيسية
        </Button>
      </PageShell>
    )
  }

  return (
    <PageShell title="الردهة" subtitle={`رمز الغرفة: ${code}`}>
      {inGame && needsTeam && (
        <p className="rounded-xl bg-violet-50 px-4 py-3 text-center font-medium text-violet-800">
          اللعبة جارية — اختر فريقك للانضمام فوراً
        </p>
      )}

      {inLobby && (
        <TimerSettings
          timers={timers}
          readOnly={!isHost}
          onSave={handleSaveTimers}
          busy={busy}
        />
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-neutral-800">اللاعبون ({players.length})</h2>
        <ul className="flex flex-col gap-2">
          {players.map((player) => (
            <li
              key={player.id}
              className="flex min-h-14 items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3"
            >
              <span className="font-medium">
                {player.name}
                {player.isHost && (
                  <span className="mr-2 text-sm text-violet-600">(المضيف)</span>
                )}
              </span>
              <span className="text-sm text-neutral-500">{teamLabel(player.team)}</span>
            </li>
          ))}
        </ul>
      </section>

      {canPickTeam && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-neutral-800">اختر فريقك</h2>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant={me.team === 'a' ? 'teamA' : 'secondary'}
              className={me.team === 'a' ? 'ring-2 ring-sky-400' : ''}
              onClick={() => pickTeam('a')}
              disabled={busy}
            >
              الفريق أ
            </Button>
            <Button
              variant={me.team === 'b' ? 'teamB' : 'secondary'}
              className={me.team === 'b' ? 'ring-2 ring-rose-400' : ''}
              onClick={() => pickTeam('b')}
              disabled={busy}
            >
              الفريق ب
            </Button>
          </div>
          {inGame && (
            <p className="text-center text-sm text-neutral-500">
              ستدخل الجولة الحالية حسب المرحلة (تلميح، تخمين، أو رهان)
            </p>
          )}
        </section>
      )}

      {inLobby && isHost && (
        <section className="flex flex-col gap-2">
          <Button onClick={handleStart} disabled={busy || !canStart}>
            ابدأ اللعبة
          </Button>
          {!canStart && (
            <p className="text-center text-sm text-neutral-500">
              يحتاج كل فريق لاعباً واحداً على الأقل
            </p>
          )}
        </section>
      )}

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-red-700">{error}</p>
      )}
    </PageShell>
  )
}
