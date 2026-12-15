import { Arena, MatchHeader } from '../components/Arena'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { APP_NAME } from '../appName'
import { isLightningRound } from '../lightningRound'
import LightningCluePhase from '../components/LightningCluePhase'
import LightningGuessingPhase from '../components/LightningGuessingPhase'
import LightningRevealPhase from '../components/LightningRevealPhase'
import WinnerScreen from '../components/WinnerScreen'
import HostMenuBar from '../components/HostMenuBar'
import VersionNotice from '../components/VersionNotice'
import { Button, PageShell } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { useHostCluePhase, useHostGuessingPhase, useHostRoundEnd } from '../hooks/usePhaseTimer'
import { CaptainMatchup, RoundEnd } from '../components/RoundTransition'
import { useRoomPresence } from '../hooks/useRoomPresence'
import { useVersionCheck } from '../hooks/useVersionCheck'
import {
  resumeBattle,
  getRoundSpectrum,
  isLightningCaptain,
  submitLightningClue,
  subscribeToRoom,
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

  const isHost = me?.isHost === true
  const isCaptain = isLightningCaptain(round, user.uid)
  const legacy = isHost && room?.status === 'playing' && round && !isLightningRound(round)
  useEffect(() => {
    if (!legacy) return
    const resume = () => resumeBattle(code, user.uid).catch(err => setError(err.message))
    resume()
    const timer = setInterval(resume, 5000)
    return () => clearInterval(timer)
  }, [code, user.uid, legacy])
  const inCluePhase = round?.phase === 'clue'
  const inGuessingPhase = round?.phase === 'guessing'
  const inRevealPhase = round?.phase === 'reveal'
  useRoomPresence(code, user.uid, room)
  useHostCluePhase(code, room, user.uid)
  useHostGuessingPhase(code, room, user.uid)
  useHostRoundEnd(code, room, user.uid)
  const versionState = useVersionCheck(room)

  const spectrum = round ? getRoundSpectrum(round) : null
  const roundKey = round
    ? `${round.id ?? round.roundSeq ?? 0}-${round.phase}-${round.spectrumIndex ?? 0}`
    : 'idle'

  async function handleClueSubmit(clueText) {
    if (!isCaptain || !inCluePhase) return
    setBusy(true)
    setError(null)
    try {
      await submitLightningClue(code, user.uid, clueText, round.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!roomLoaded) {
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

  if (!me || (room.status === 'playing' && !me.team)) {
    return (
      <PageShell title={APP_NAME} subtitle={`رمز الغرفة: ${code}`}>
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
          players={players}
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

  if (!isLightningRound(round)) {
    return (
      <PageShell title={APP_NAME} subtitle={`رمز الغرفة: ${code}`}>
        <p className="text-center text-neutral-500">{error || 'جاري تجهيز المبارزة…'}</p>
        {isHost && <HostMenuBar code={code} room={room} userId={user.uid} onError={setError} />}
      </PageShell>
    )
  }

  return (
    <Arena code={code} round={round} room={room} userId={user.uid} onError={setError}>
      <VersionNotice versionState={versionState} />

      {!players.some((p) => p.isHost) && Object.keys(room.players ?? {}).length > 0 && (
        <p className="rounded-lg bg-neutral-100 px-3 py-2 text-center text-xs text-neutral-600">
          المضيف غير متصل — يدير الجولة لاعب آخر
        </p>
      )}

      {round.phase === 'captains' && (
        <CaptainMatchup key={round.id} code={code} room={room} userId={user.uid} />
      )}
      {round.phase === 'ending' && <RoundEnd />}
      {(inCluePhase || inGuessingPhase) && <MatchHeader room={room} round={round} userId={user.uid} />}

      {inCluePhase && (
        <LightningCluePhase
          key={roundKey}
          code={code}
          round={round}
          spectrum={spectrum}
          room={room}
          players={players}
          userId={user.uid}
          onSubmit={handleClueSubmit}
          busy={busy}
        />
      )}

      {inGuessingPhase && (
        <LightningGuessingPhase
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

      {inRevealPhase && (
        <LightningRevealPhase
          userId={user.uid}
          key={roundKey}
          code={code}
          room={room}
          round={round}
          spectrum={spectrum}
          players={players}
          onError={setError}
          busy={busy}
          setBusy={setBusy}
        />
      )}

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-red-800">
          {error}
        </p>
      )}
    </Arena>
  )
}
