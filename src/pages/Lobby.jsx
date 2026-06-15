import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { APP_NAME } from '../appName'
import TimerSettings from '../components/TimerSettings'
import VersionNotice from '../components/VersionNotice'
import { Button, PageShell, TextInput } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { useRoomPresence } from '../hooks/useRoomPresence'
import { useVersionCheck } from '../hooks/useVersionCheck'
import {
  ensureTeamNames,
  getRoomTimers,
  getTargetScore,
  joinGame,
  randomizeLobbyTeams,
  setLobbySettings,
  setPlayerTeam,
  startGame,
  subscribeToRoom,
  teamDisplay,
} from '../lib/game'
import { isValidRoomCode, normalizeRoomCode } from '../lib/roomCode'
import {
  getTeamColors,
  playerNameClasses,
  playerRowClasses,
  playerTeamLabelClasses,
} from '../lib/teamColors'
import { getSavedPlayerName, rememberPlayerName } from '../lib/playerName'

function teamLabel(team, room) {
  return team ? teamDisplay(team, room) : 'بدون فريق'
}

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
  const [joining, setJoining] = useState(false)
  const namesEnsuredRef = useRef(false)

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
  const canPickTeam = inLobby || inGame
  const timers = getRoomTimers(room)
  const targetScore = getTargetScore(room)
  const versionState = useVersionCheck(room)

  useEffect(() => {
    if (inGame && me?.team) {
      navigate(`/game/${code}`, { replace: true })
    }
  }, [inGame, me?.team, code, navigate])

  useEffect(() => {
    if (!authReady || !user?.uid || !room || me || joining) return

    const savedName = getSavedPlayerName()
    if (!savedName) return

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

  useEffect(() => {
    if (!room || !isHost || !inLobby) return
    if (namesEnsuredRef.current || room.teamNames?.a) {
      namesEnsuredRef.current = true
      return
    }
    ensureTeamNames(code, user.uid, room)
      .then(() => {
        namesEnsuredRef.current = true
      })
      .catch(() => {})
  }, [room, isHost, inLobby, code, user.uid])

  async function pickTeam(team) {
    setError(null)
    setRoom((prev) => {
      if (!prev?.players?.[user.uid]) return prev
      return {
        ...prev,
        players: {
          ...prev.players,
          [user.uid]: { ...prev.players[user.uid], team },
        },
      }
    })
    try {
      await setPlayerTeam(code, user.uid, team)
    } catch (err) {
      setError(err.message)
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
    <PageShell title={APP_NAME} subtitle={`رمز الغرفة: ${code}`}>
      <VersionNotice versionState={versionState} />

      {inGame && !me.team && (
        <p className="rounded-xl bg-violet-50 px-4 py-3 text-center font-medium text-violet-800">
          اللعبة جارية — اختر فريقك للانضمام فوراً
        </p>
      )}

      {inGame && me.team && (
        <p className="rounded-xl bg-neutral-50 px-4 py-3 text-center text-sm text-neutral-600">
          اللعبة جارية — يمكنك تغيير فريقك في أي وقت
        </p>
      )}

      {inLobby && (
        <TimerSettings
          timers={timers}
          targetScore={targetScore}
          readOnly={!isHost}
          onChange={handleSettingsChange}
        />
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-neutral-800">اللاعبون ({players.length})</h2>
        <ul className="flex flex-col gap-2">
          {players.map((player) => (
            <li
              key={player.id}
              className={`flex min-h-14 items-center justify-between px-4 py-3 ${playerRowClasses(player.team)}`}
            >
              <span className={player.team ? playerNameClasses(player.team) : 'font-medium'}>
                {player.name}
                {player.isHost && (
                  <span className="mr-2 text-sm text-violet-600">(المضيف)</span>
                )}
              </span>
              <span className={playerTeamLabelClasses(player.team)}>
                {teamLabel(player.team, room)}
              </span>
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
              className={me.team === 'a' ? getTeamColors('a').pickRing : ''}
              onClick={() => pickTeam('a')}
              disabled={busy}
            >
              {teamDisplay('a', room)}
            </Button>
            <Button
              variant={me.team === 'b' ? 'teamB' : 'secondary'}
              className={me.team === 'b' ? getTeamColors('b').pickRing : ''}
              onClick={() => pickTeam('b')}
              disabled={busy}
            >
              {teamDisplay('b', room)}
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
          <Button
            variant="secondary"
            onClick={handleRandomizeTeams}
            disabled={busy || players.length < 2}
          >
            توزيع عشوائي للفرق
          </Button>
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

