import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CaptainClueInput, ClueDisplay, PhaseCountdown } from '../components/CluePhase'
import SpectrumBar from '../components/SpectrumBar'
import { Button, PageShell } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { useCountdown, useHostCluePhase } from '../hooks/usePhaseTimer'
import { setClueText, signalClueDone, subscribeToRoom, teamDisplay } from '../lib/game'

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

  useHostCluePhase(code, room, isHost)

  const { expired: clueExpired } = useCountdown(inCluePhase ? round?.phaseEndsAt : null)

  const saveClue = useCallback(
    async (text) => {
      try {
        await setClueText(code, text)
      } catch (err) {
        setError(err.message)
      }
    },
    [code],
  )

  async function handleClueDone(clueText) {
    if (!isCaptain || !inCluePhase) return
    setBusy(true)
    setError(null)
    try {
      await setClueText(code, clueText)
      await signalClueDone(code)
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
      {inCluePhase && (
        <PhaseCountdown phaseEndsAt={round.phaseEndsAt} label="الوقت المتبقي للتلميح" />
      )}

      <section className="rounded-xl bg-violet-50 px-4 py-4 text-center">
        <p className="text-lg font-semibold text-violet-900">
          دور {teamDisplay(round.activeTeam)}
        </p>
        <p className="mt-1 text-neutral-700">
          القائد:{' '}
          <span className="font-semibold">{captain?.name ?? '—'}</span>
          {isCaptain && <span className="mr-1 text-sm text-violet-600">(أنت)</span>}
        </p>
        {inCluePhase && !isCaptain && (
          <p className="mt-2 text-sm font-medium text-neutral-600">الكابتن يعطي التلميح…</p>
        )}
        {inGuessingPhase && (
          <p className="mt-2 text-sm text-neutral-600">مرحلة التخمين — قريباً</p>
        )}
      </section>

      <ClueDisplay clue={round.clue} />

      <section className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="text-center text-lg font-semibold text-neutral-800">طيف الإجابة</h2>
        <SpectrumBar
          left={round.left}
          right={round.right}
          targetCenter={round.targetCenter}
          showTarget={isCaptain}
        />
        {isCaptain && inCluePhase && (
          <p className="text-center text-xs text-violet-600">
            المناطق الملوّنة = نقاط 1–4 (أغمق = أعلى)
          </p>
        )}
      </section>

      {isCaptain && inCluePhase && !clueExpired && (
        <CaptainClueInput
          initialClue={round.clue}
          onSave={saveClue}
          onDone={handleClueDone}
          busy={busy}
        />
      )}

      {inCluePhase && clueExpired && !round.clue?.trim() && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-red-700">
          انتهى الوقت — لا نقاط، ينتقل الدور للفريق الآخر
        </p>
      )}

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-red-700">{error}</p>
      )}
    </PageShell>
  )
}
