import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  getCategoryBannerIcon,
  getCategoryCluePlaceholder,
  getCategoryLabel,
  getCategoryRoundHint,
  isCategoryRound,
} from '../categoryRounds'
import { APP_NAME } from '../appName'
import { DUEL_RULE_HINT, isLightningRound } from '../lightningRound'
import BettingPhase from '../components/BettingPhase'
import CategoryBanner from '../components/CategoryBanner'
import { CaptainClueInput, ClueDisplay } from '../components/CluePhase'
import GuessingPhase from '../components/GuessingPhase'
import LightningBanner from '../components/LightningBanner'
import LightningCluePhase from '../components/LightningCluePhase'
import LightningGuessingPhase from '../components/LightningGuessingPhase'
import LightningRevealPhase from '../components/LightningRevealPhase'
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
  getRoundTheme,
  getRoundSpectrum,
  getScores,
  getTargetScore,
  isLightningCaptain,
  submitClue,
  submitLightningClue,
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
  const lightningRound = round ? isLightningRound(round) : false
  const isCaptain = lightningRound
    ? isLightningCaptain(round, user.uid)
    : round?.captainId === user.uid
  const inCluePhase = round?.phase === 'clue'
  const inGuessingPhase = round?.phase === 'guessing'
  const inBettingPhase = round?.phase === 'betting' && !lightningRound
  const inRevealPhase = round?.phase === 'reveal'
  const clueSubmitted = lightningRound
    ? Boolean(me?.team && round?.clueFinished?.[me.team])
    : Boolean(round?.clue?.trim())
  const categoryRound = round ? isCategoryRound(round) : false
  const roundTheme = round ? getRoundTheme(round) : null
  const categoryLabel = round ? getCategoryLabel(round) : null
  const categoryCluePlaceholder = round ? getCategoryCluePlaceholder(round) : null
  const categoryRoundHint = round ? getCategoryRoundHint(round) : null
  const categoryBannerIcon = round ? getCategoryBannerIcon(round) : null
  const canSwapSpectrum =
    isCaptain &&
    inCluePhase &&
    !clueSubmitted &&
    !round?.spectrumSwapped &&
    !lightningRound

  useRoomPresence(code, user.uid, room)
  useHostCluePhase(code, room, user.uid)
  useHostGuessingPhase(code, room, user.uid)
  useBettingAdvance(code, room, user.uid)
  useRevealAdvance(code, room, user.uid)
  const versionState = useVersionCheck(room)

  const spectrum = round ? getRoundSpectrum(round) : null
  const roundKey = round
    ? `${round.roundSeq ?? 0}-${round.roundType ?? 'normal'}-${round.categoryId ?? ''}-${round.phase}-${round.spectrumIndex ?? 0}`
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
      if (lightningRound) {
        await submitLightningClue(code, user.uid, clueText)
      } else {
        await submitClue(code, clueText)
      }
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

  if (!round) {
    return (
      <PageShell title={APP_NAME} subtitle={`رمز الغرفة: ${code}`}>
        <p className="text-center text-neutral-500">جاري التحميل...</p>
      </PageShell>
    )
  }

  return (
    <PageShell
      title={APP_NAME}
      subtitle={`رمز الغرفة: ${code}`}
      themeClassName={roundTheme?.pageBg ?? ''}
      titleClassName={roundTheme?.pageTitle ?? 'text-violet-700'}
      subtitleClassName={roundTheme?.pageSubtitle ?? 'text-neutral-600'}
    >
      <VersionNotice versionState={versionState} />

      {isHost && (
        <HostMenuBar code={code} room={room} userId={user.uid} onError={setError} />
      )}

      {!players.some((p) => p.isHost) && Object.keys(room.players ?? {}).length > 0 && (
        <p className="rounded-lg bg-neutral-100 px-3 py-2 text-center text-xs text-neutral-600">
          المضيف غير متصل — يدير الجولة لاعب آخر
        </p>
      )}

      {lightningRound && (
        <>
          <LightningBanner theme={roundTheme} isDecider={round.isDecider === true} />
          <p className={`text-center text-sm ${roundTheme?.pageSubtitle ?? 'text-neutral-500'}`}>
            {DUEL_RULE_HINT}
          </p>
        </>
      )}

      {categoryRound && !lightningRound && (
        <>
          <CategoryBanner label={categoryLabel} icon={categoryBannerIcon} theme={roundTheme} />
          {categoryRoundHint && (
            <p className={`text-center text-sm ${roundTheme?.pageSubtitle ?? 'text-neutral-500'}`}>
              {categoryRoundHint}
            </p>
          )}
        </>
      )}

      {!inRevealPhase && (
        <PhaseStatusBar
          round={round}
          room={room}
          players={players}
          userId={user.uid}
          theme={roundTheme}
        />
      )}

      {!inRevealPhase && (
        <Scoreboard
          scores={scores}
          targetScore={targetScore}
          teamNames={room.teamNames}
          cardClass={roundTheme?.card}
        />
      )}

      {inCluePhase && lightningRound && (
        <LightningCluePhase
          key={roundKey}
          round={round}
          spectrum={spectrum}
          room={room}
          players={players}
          userId={user.uid}
          theme={roundTheme}
          onSubmit={handleClueSubmit}
          busy={busy}
          isDecider={round.isDecider === true}
        />
      )}

      {inCluePhase && !lightningRound && (
        <div key={roundKey} className="flex flex-col gap-4">
          <ClueDisplay clue={round.clue} visible={clueSubmitted} theme={roundTheme} />
          <section className={`flex flex-col gap-3 rounded-xl border p-4 ${roundTheme?.card}`}>
            <SpectrumBar
              left={spectrum.left}
              right={spectrum.right}
              targetCenter={round.targetCenter}
              showTarget={isCaptain}
            />
          </section>
          {isCaptain && !clueSubmitted && canSwapSpectrum && (
            <Button
              variant="secondary"
              onClick={handleSwapSpectrum}
              disabled={busy || round.spectrumSwapped}
              className={roundTheme?.secondaryBtn}
            >
              {round.spectrumSwapped ? 'تم تغيير الكلمات' : 'تغيير الكلمات (مرة واحدة)'}
            </Button>
          )}
          {isCaptain && !clueSubmitted && (
            <CaptainClueInput
              onSubmit={handleClueSubmit}
              busy={busy}
              theme={roundTheme}
              categoryLabel={categoryLabel}
              cluePlaceholder={categoryCluePlaceholder}
            />
          )}
        </div>
      )}

      {inGuessingPhase && lightningRound && (
        <LightningGuessingPhase
          key={roundKey}
          code={code}
          round={round}
          spectrum={spectrum}
          room={room}
          players={players}
          userId={user.uid}
          onError={setError}
          theme={roundTheme}
          isDecider={round.isDecider === true}
        />
      )}

      {inGuessingPhase && !lightningRound && (
        <GuessingPhase
          key={roundKey}
          code={code}
          round={round}
          spectrum={spectrum}
          players={players}
          userId={user.uid}
          onError={setError}
          theme={roundTheme}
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
          players={players}
          onError={setError}
          theme={roundTheme}
        />
      )}

      {inRevealPhase && lightningRound && (
        <LightningRevealPhase
          key={roundKey}
          code={code}
          room={room}
          round={round}
          spectrum={spectrum}
          players={players}
          onError={setError}
          busy={busy}
          setBusy={setBusy}
          theme={roundTheme}
        />
      )}

      {inRevealPhase && !lightningRound && (
        <RevealPhase
          key={roundKey}
          code={code}
          room={room}
          round={round}
          spectrum={spectrum}
          players={players}
          onError={setError}
          busy={busy}
          setBusy={setBusy}
          theme={roundTheme}
        />
      )}

      {error && (
        <p
          className={`rounded-xl px-4 py-3 text-center ${
            lightningRound ? 'bg-red-900/50 text-red-200' : 'bg-red-50 text-red-700'
          }`}
        >
          {error}
        </p>
      )}
    </PageShell>
  )
}
