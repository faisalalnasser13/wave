import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import BettingPhase from '../components/BettingPhase'
import { CaptainClueInput, ClueDisplay, PhaseCountdown } from '../components/CluePhase'
import GuessingPhase from '../components/GuessingPhase'
import RevealPhase from '../components/RevealPhase'
import SpectrumBar from '../components/SpectrumBar'
import WinnerScreen from '../components/WinnerScreen'
import { Button, PageShell } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import {
  useCountdown,
  useHostCluePhase,
  useHostGuessingPhase,
} from '../hooks/usePhaseTimer'
import { useBettingAdvance, useRevealAdvance } from '../hooks/useBettingRevealAdvance'
import { getScores, submitClue, subscribeToRoom, teamDisplay } from '../lib/game'
import { isValidRoomCode, normalizeRoomCode } from '../lib/roomCode'

export default function Game() {
  const { code: rawCode } = useParams()
  const code = normalizeRoomCode(rawCode ?? '')
  const { user } = useAuth()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!isValidRoomCode(code)) {
      navigate('/', { replace: true })
    }
  }, [code, navigate])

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

  const isFinished = room?.status === 'finished'

  const players = useMemo(() => {
    if (!room?.players) return []
    return Object.entries(room.players).map(([id, player]) => ({ id, ...player }))
  }, [room])

  const me = players.find((p) => p.id === user.uid)
  const round = room?.round
  const scores = getScores(room)
  const isHost = me?.isHost === true
  const isCaptain = round?.captainId === user.uid
  const captain = players.find((p) => p.id === round?.captainId)
  const inCluePhase = round?.phase === 'clue'
  const inGuessingPhase = round?.phase === 'guessing'
  const inBettingPhase = round?.phase === 'betting'
  const inRevealPhase = round?.phase === 'reveal'
  const clueSubmitted = Boolean(round?.clue?.trim())

  useHostCluePhase(code, room, isHost)
  useHostGuessingPhase(code, room, isHost)
  useBettingAdvance(code, room)
  useRevealAdvance(code, room)

  const { expired: clueExpired } = useCountdown(inCluePhase ? round?.phaseEndsAt : null)

  async function handleClueSubmit(clueText) {
    if (!isCaptain || !inCluePhase) return
    setBusy(true)
    setError(null)
    try {
      await submitClue(code, clueText)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!room) {
    return (
      <PageShell title="موجة" subtitle={`رمز الغرفة: ${code}`}>
        <p className="text-center text-neutral-500">جاري التحميل...</p>
      </PageShell>
    )
  }

  if (isFinished) {
    return (
      <>
        <WinnerScreen
          code={code}
          room={room}
          userId={user.uid}
          isHost={isHost}
          onError={setError}
          busy={busy}
          setBusy={setBusy}
        />
        {error && (
          <p className="mx-auto mt-4 max-w-md rounded-xl bg-red-50 px-4 py-3 text-center text-red-700">
            {error}
          </p>
        )}
      </>
    )
  }

  if (!round) {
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
      <div className="flex justify-center gap-6 rounded-xl bg-neutral-100 px-4 py-3 text-center">
        <div>
          <p className="text-xs text-neutral-500">الفريق أ</p>
          <p className="text-2xl font-bold text-sky-700">{scores.a}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">الفريق ب</p>
          <p className="text-2xl font-bold text-rose-700">{scores.b}</p>
        </div>
      </div>

      {inCluePhase && (
        <>
          <PhaseCountdown phaseEndsAt={round.phaseEndsAt} label="الوقت المتبقي للتلميح" />
          <section className="rounded-xl bg-violet-50 px-4 py-4 text-center">
            <p className="text-lg font-semibold text-violet-900">
              دور {teamDisplay(round.activeTeam)}
            </p>
            <p className="mt-1 text-neutral-700">
              القائد:{' '}
              <span className="font-semibold">{captain?.name ?? '—'}</span>
              {isCaptain && <span className="mr-1 text-sm text-violet-600">(أنت)</span>}
            </p>
            {!isCaptain && !clueSubmitted && (
              <p className="mt-2 text-sm font-medium text-neutral-600">الكابتن يعطي التلميح…</p>
            )}
          </section>
          <ClueDisplay clue={round.clue} visible={clueSubmitted} />
          <section className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4">
            <h2 className="text-center text-lg font-semibold text-neutral-800">طيف الإجابة</h2>
            <SpectrumBar
              left={round.left}
              right={round.right}
              targetCenter={round.targetCenter}
              showTarget={isCaptain}
            />
          </section>
          {isCaptain && !clueSubmitted && !clueExpired && (
            <CaptainClueInput onSubmit={handleClueSubmit} busy={busy} />
          )}
          {clueExpired && !clueSubmitted && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-red-700">
              انتهى الوقت — لا نقاط، ينتقل الدور للفريق الآخر
            </p>
          )}
        </>
      )}

      {inGuessingPhase && (
        <GuessingPhase
          code={code}
          round={round}
          players={players}
          userId={user.uid}
          onError={setError}
        />
      )}

      {inBettingPhase && (
        <BettingPhase
          code={code}
          round={round}
          room={room}
          me={me}
          onError={setError}
        />
      )}

      {inRevealPhase && (
        <RevealPhase
          code={code}
          room={room}
          round={round}
          onError={setError}
          busy={busy}
          setBusy={setBusy}
        />
      )}

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-red-700">{error}</p>
      )}
    </PageShell>
  )
}
