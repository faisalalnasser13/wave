import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, PageShell } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { setPlayerTeam, startGame, subscribeToRoom, teamDisplay } from '../lib/game'

function teamLabel(team) {
  return team ? teamDisplay(team) : 'بدون فريق'
}

export default function Lobby() {
  const { code } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const unsubscribe = subscribeToRoom(
      code,
      (data) => setRoom(data),
      (err) => setError(err.message),
    )
    return unsubscribe
  }, [code])

  const players = useMemo(() => {
    if (!room?.players) return []
    return Object.entries(room.players).map(([id, player]) => ({ id, ...player }))
  }, [room])

  const me = players.find((p) => p.id === user.uid)
  const isHost = me?.isHost === true
  const teamACount = players.filter((p) => p.team === 'a').length
  const teamBCount = players.filter((p) => p.team === 'b').length
  const canStart = teamACount >= 1 && teamBCount >= 1
  const inLobby = room?.status === 'lobby'

  useEffect(() => {
    if (room?.status === 'playing') {
      navigate(`/game/${code}`, { replace: true })
    }
  }, [room?.status, code, navigate])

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

  async function handleStart() {
    if (!isHost || !canStart) return
    setBusy(true)
    setError(null)
    try {
      await startGame(code, players)
      navigate(`/game/${code}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!room) {
    return (
      <PageShell title="الردهة" subtitle={`رمز الغرفة: ${code}`}>
        <p className="text-center text-neutral-500">جاري التحميل...</p>
      </PageShell>
    )
  }

  if (!me) {
    return (
      <PageShell title="الردهة" subtitle={`رمز الغرفة: ${code}`}>
        <p className="text-center text-red-600">أنت لست في هذه الغرفة</p>
        <Button variant="secondary" onClick={() => navigate('/')}>
          العودة للرئيسية
        </Button>
      </PageShell>
    )
  }

  return (
    <PageShell title="الردهة" subtitle={`رمز الغرفة: ${code}`}>
      {!inLobby && (
        <p className="rounded-xl bg-violet-50 px-4 py-3 text-center font-medium text-violet-800">
          جاري الانتقال للعبة...
        </p>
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

      {inLobby && (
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
