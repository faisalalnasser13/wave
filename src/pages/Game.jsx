import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import SpectrumBar from '../components/SpectrumBar'
import { Button, PageShell } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { beginGuessing, subscribeToRoom, teamDisplay } from '../lib/game'

export default function Game() {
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

  useEffect(() => {
    if (room?.status === 'lobby') {
      navigate(`/lobby/${code}`, { replace: true })
    }
  }, [room?.status, code, navigate])

  const players = useMemo(() => {
    if (!room?.players) return []
    return Object.entries(room.players).map(([id, player]) => ({ id, ...player }))
  }, [room])

  const me = players.find((p) => p.id === user.uid)
  const round = room?.round
  const isHost = me?.isHost === true
  const isCaptain = round?.captainId === user.uid
  const captain = players.find((p) => p.id === round?.captainId)
  const inCluePhase = round?.phase === 'clue'
  const inGuessingPhase = round?.phase === 'guessing'

  async function handleBeginGuessing() {
    if (!isHost || !inCluePhase) return
    setBusy(true)
    setError(null)
    try {
      await beginGuessing(code)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!room || !round) {
    return (
      <PageShell title="موجة" subtitle={`رمز الغرفة: ${code}`}>
        <p className="text-center text-neutral-500">جاري التحميل...</p>
      </PageShell>
    )
  }

  if (!me) {
    return (
      <PageShell title="موجة" subtitle={`رمز الغرفة: ${code}`}>
        <p className="text-center text-red-600">أنت لست في هذه الغرفة</p>
        <Button variant="secondary" onClick={() => navigate('/')}>
          العودة للرئيسية
        </Button>
      </PageShell>
    )
  }

  return (
    <PageShell title="موجة" subtitle={`رمز الغرفة: ${code}`}>
      <section className="rounded-xl bg-violet-50 px-4 py-4 text-center">
        <p className="text-lg font-semibold text-violet-900">
          دور {teamDisplay(round.activeTeam)}
        </p>
        <p className="mt-1 text-neutral-700">
          القائد:{' '}
          <span className="font-semibold">{captain?.name ?? '—'}</span>
          {isCaptain && <span className="mr-1 text-sm text-violet-600">(أنت)</span>}
        </p>
        {inCluePhase && (
          <p className="mt-2 text-sm text-neutral-600">
            {isCaptain
              ? 'أعطِ فريقك تلميحاً — لا تكشف الهدف!'
              : 'استمع لتلميح القائد'}
          </p>
        )}
        {inGuessingPhase && (
          <p className="mt-2 text-sm text-neutral-600">مرحلة التخمين — قريباً</p>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="text-center text-lg font-semibold text-neutral-800">طيف الإجابة</h2>
        <SpectrumBar
          left={round.left}
          right={round.right}
          targetCenter={round.targetCenter}
          showTarget={isCaptain}
        />
        {isCaptain && (
          <p className="text-center text-xs text-violet-600">
            المناطق الملوّنة = نقاط 1–4 (أغمق = أعلى)
          </p>
        )}
      </section>

      {isHost && inCluePhase && (
        <Button onClick={handleBeginGuessing} disabled={busy}>
          بدأ التخمين
        </Button>
      )}

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-red-700">{error}</p>
      )}
    </PageShell>
  )
}
