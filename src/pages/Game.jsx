import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import BettingPhase from '../components/BettingPhase'
import { CaptainClueInput, ClueDisplay } from '../components/CluePhase'
import GuessingPhase from '../components/GuessingPhase'
import RevealPhase from '../components/RevealPhase'
import SpectrumBar from '../components/SpectrumBar'
import WinnerScreen from '../components/WinnerScreen'
import Scoreboard from '../components/Scoreboard'
import HostMenuBar from '../components/HostMenuBar'
import PhaseStatusBar from '../components/PhaseStatusBar'
import VersionNotice from '../components/VersionNotice'
import { Button, PageShell } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { useHostCluePhase, useHostGuessingPhase } from '../hooks/usePhaseTimer'
import { useBettingAdvance, useRevealAdvance } from '../hooks/useBettingRevealAdvance'
import { useRoomPresence } from '../hooks/useRoomPresence'
import { useVersionCheck } from '../hooks/useVersionCheck'
import {
  getRoundSpectrum,
  getScores,
  getTargetScore,
  submitClue,
  subscribeToRoom,
  swapCaptainSpectrum,
} from '../lib/game'
import { isValidRoomCode, normalizeRoomCode } from '../lib/roomCode'

export default function Game() {
  const { code: rawCode } = useParams()
  const code = normalizeRoomCode(rawCode ?? '')
  const { user } = useAuth()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [roomLoaded, setRoomLoaded] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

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
  const isFinished = room?.status === 'finished'

  useEffect(() => {
    if (!roomLoaded || !room) return
    if (!me) {
      navigate(`/lobby/${code}`, { replace: true })
      return
    }
    if (room.status === 'playing' && !me.team) {
      navigate(`/lobby/${code}`, { replace: true })
    }
  }, [roomLoaded, room, me, code, navigate])

  const scores = getScores(room)
  const targetScore = getTargetScore(room)
  const isHost = me?.isHost === true
  const isCaptain = round?.captainId === user.uid
  const inCluePhase = round?.phase === 'clue'
  const inGuessingPhase = round?.phase === 'guessing'
  const inBettingPhase = round?.phase === 'betting'
  const inRevealPhase = round?.phase === 'reveal'
  const clueSubmitted = Boolean(round?.clue?.trim())
  const canSwapSpectrum = isCaptain && inCluePhase && !clueSubmitted && !round?.spectrumSwapped

  useRoomPresence(code, user.uid, room)
  useHostCluePhase(code, room, user.uid)
  useHostGuessingPhase(code, room, user.uid)
  useBettingAdvance(code, room, user.uid)
  useRevealAdvance(code, room, user.uid)
  const versionState = useVersionCheck(room)

  const spectrum = round ? getRoundSpectrum(round) : null
  const roundKey = round
    ? `${round.roundSeq ?? 0}-${round.phase}-${round.spectrumIndex ?? 0}`
    : 'idle'

  async function handleSwapSpectrum() {
    if (!canSwapSpectrum) return
    setBusy(true)
    setError(null)
    try {
      await swapCaptainSpectrum(code, user.uid)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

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

  if (!roomLoaded) {
    return (
      <PageShell title="موجة" subtitle={`رمز الغرفة: ${code}`}>
        <p className="text-center text-neutral-500">جاري التحميل...</p>
      </PageShell>
    )
  }

  if (!room) {
    return (
      <PageShell title="موجة" subtitle={`رمز الغرفة: ${code}`}>
        <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-red-700">
          الغرفة غير موجودة — تحقق من الرمز
        </p>
        <Button variant="secondary" onClick={() => navigate('/')}>
          العودة للرئيسية
        </Button>
      </PageShell>
    )
  }

  if (!me || (room.status === 'playing' && !me.team)) {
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

  return (
    <PageShell title="موجة" subtitle={`رمز الغرفة: ${code}`}>
      <VersionNotice versionState={versionState} />

      {isHost && (
        <HostMenuBar code={code} room={room} userId={user.uid} onError={setError} />
      )}

      {!players.some((p) => p.isHost) && Object.keys(room.players ?? {}).length > 0 && (
        <p className="rounded-lg bg-neutral-100 px-3 py-2 text-center text-xs text-neutral-600">
          المضيف غير متصل — يدير الجولة لاعب آخر
        </p>
      )}

      {!inRevealPhase && (
        <PhaseStatusBar round={round} room={room} players={players} userId={user.uid} />
      )}

      {!inRevealPhase && (
        <Scoreboard scores={scores} targetScore={targetScore} teamNames={room.teamNames} />
      )}

      {inCluePhase && (
        <div key={roundKey} className="flex flex-col gap-4">
          <ClueDisplay clue={round.clue} visible={clueSubmitted} />
          <section className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4">
            <SpectrumBar
              left={spectrum.left}
              right={spectrum.right}
              targetCenter={round.targetCenter}
              showTarget={isCaptain}
            />
          </section>
          {isCaptain && !clueSubmitted && (
            <Button
              variant="secondary"
              onClick={handleSwapSpectrum}
              disabled={busy || round.spectrumSwapped}
            >
              {round.spectrumSwapped ? 'تم تغيير الكلمات' : 'تغيير الكلمات (مرة واحدة)'}
            </Button>
          )}
          {isCaptain && !clueSubmitted && (
            <CaptainClueInput onSubmit={handleClueSubmit} busy={busy} />
          )}
        </div>
      )}

      {inGuessingPhase && (
        <GuessingPhase
          key={roundKey}
          code={code}
          round={round}
          spectrum={spectrum}
          room={room}
          players={players}
          userId={user.uid}
          onError={setError}
        />
      )}

      {inBettingPhase && (
        <BettingPhase
          key={roundKey}
          code={code}
          round={round}
          spectrum={spectrum}
          room={room}
          me={me}
          onError={setError}
        />
      )}

      {inRevealPhase && (
        <RevealPhase
          key={roundKey}
          code={code}
          room={room}
          round={round}
          spectrum={spectrum}
          players={players}
          userId={user.uid}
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
