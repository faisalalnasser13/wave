import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { DEFAULT_THEME } from '../categoryThemes'
import { activeTeamSubmissionMarkers } from '../lib/guessAverage'
import { getGuesserMarkerColor } from '../lib/teamColors'
import BetButtons from './BetButtons'
import SpectrumRevealBar from './SpectrumRevealBar'
import Scoreboard from './Scoreboard'
import { Button } from './ui'
import { getOpposingTeam, getScores, getTargetScore, requestNextRound, teamDisplay } from '../lib/game'

export default function RevealPhase({
  code,
  room,
  round,
  spectrum,
  players,
  onError,
  busy,
  setBusy,
  theme = DEFAULT_THEME,
}) {
  const scores = getScores(room)
  const targetScore = getTargetScore(room)
  const activeTeam = round.activeTeam
  const opposing = getOpposingTeam(room)
  const bandPoints = round.bandPoints ?? round.lastPoints ?? 0
  const betPoints = round.betPoints ?? 0
  const guesser = players.find((p) => p.id === round.guesserId)
  const submissionMarkers = useMemo(
    () => activeTeamSubmissionMarkers(players, round),
    [players, round],
  )

  async function handleContinue() {
    setBusy(true)
    try {
      await requestNextRound(code)
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Scoreboard
        scores={scores}
        targetScore={targetScore}
        teamNames={room.teamNames}
        large
        cardClass={theme.card}
      />

      <motion.section
        className={`rounded-xl px-4 py-4 text-center ${theme.revealHeader}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <p className="text-xl font-bold">كشف الهدف!</p>
        <p className={`mt-1 text-sm ${theme.revealHeaderSub}`}>راجع النقاط ثم اضغط «الجولة التالية»</p>
      </motion.section>

      <section className={`flex flex-col gap-4 rounded-xl border p-4 ${theme.card}`}>
        <h2 className="text-center text-lg font-semibold text-neutral-800">النتيجة</h2>
        <SpectrumRevealBar
          left={spectrum.left}
          right={spectrum.right}
          guess={round.guess}
          guesserId={round.guesserId}
          submissionMarkers={submissionMarkers}
          activeTeam={round.activeTeam}
          guessAverageUsed={round.guessAverageUsed}
          targetCenter={round.targetCenter}
          showTarget
          animateTarget
        />
      </section>

      <motion.section
        className={`flex flex-col gap-2 rounded-xl border p-4 text-center text-neutral-700 ${theme.card}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.85, duration: 0.4 }}
      >
        <h3 className="font-semibold text-neutral-800">نقاط هذه الجولة</h3>
        <p>
          {teamDisplay(activeTeam, room)}:{' '}
          <span className={`font-bold ${theme.scoreAccent}`}>{bandPoints}</span> (التخمين)
          {round.guessAverageUsed && (
            <span className="text-sm text-neutral-500"> — متوسط التأكيدات</span>
          )}
          {guesser && !round.guessAverageUsed && (
            <span className={`text-sm ${getGuesserMarkerColor(round.activeTeam, 0).text}`}>
              {' '}
              — {guesser.name}
            </span>
          )}
          {!guesser && round.guess != null && round.lastPoints === 0 && !round.clue?.trim() && (
            <span className="text-sm text-neutral-500"> — بدون تلميح</span>
          )}
          {!guesser && round.guess != null && !(round.lastPoints === 0 && !round.clue?.trim()) && (
            <span className="text-sm text-neutral-500"> — انتهى الوقت</span>
          )}
        </p>
        <p>
          {teamDisplay(opposing, room)}:{' '}
          <span className={`font-bold ${theme.scoreAccent}`}>{betPoints}</span> (الرهان)
          {round.bet?.direction ? (
            <span className="text-sm text-neutral-500">
              {' '}
              — {round.betCorrect ? 'صحيح ✓' : 'خطأ'}
            </span>
          ) : (
            <span className="text-sm text-neutral-500"> — لم يُراهن</span>
          )}
        </p>
        {round.bet?.direction && (
          <div className="mt-1">
            <BetButtons spectrum={spectrum} chosen={round.bet.direction} interactive={false} />
          </div>
        )}
      </motion.section>

      <Button
        onClick={handleContinue}
        disabled={busy || round.nextRequested}
        className={theme.primaryBtn}
      >
        {busy || round.nextRequested ? 'جاري الانتقال…' : 'الجولة التالية'}
      </Button>
    </>
  )
}
