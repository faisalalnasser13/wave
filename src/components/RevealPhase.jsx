import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { DEFAULT_THEME } from '../categoryThemes'
import { activeTeamSubmissionMarkers } from '../lib/guessAverage'
import { getGuesserMarkerColor, getTeamColors } from '../lib/teamColors'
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
        players={players}
        large
        cardClass={theme.card}
      />

      {round.guessTimedOut && (
        <p
          className={`rounded-xl border px-4 py-3 text-center text-base font-bold leading-snug ${theme.revealHeader}`}
        >
          انتهى الوقت — لم يُؤكَّد التخمين
        </p>
      )}

      <section className={`flex flex-col gap-4 rounded-xl border p-4 ${theme.card}`}>
        <SpectrumRevealBar
          left={spectrum.left}
          right={spectrum.right}
          guess={round.guess}
          guesserId={round.guesserId}
          submissionMarkers={submissionMarkers}
          players={players}
          activeTeam={round.activeTeam}
          guessAverageUsed={round.guessAverageUsed}
          targetCenter={round.targetCenter}
          showTarget
          animateTarget
        />
      </section>

      <motion.section
        className={`flex justify-center gap-8 rounded-xl border px-4 py-4 text-center ${theme.card}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.35 }}
      >
        <div>
          <p className="text-xs opacity-60">{teamDisplay(activeTeam, room)}</p>
          <p className={`text-4xl font-black tabular-nums ${getTeamColors(activeTeam).score}`}>
            +{bandPoints}
          </p>
        </div>
        <div>
          <p className="text-xs opacity-60">{teamDisplay(opposing, room)}</p>
          <p className={`text-4xl font-black tabular-nums ${getTeamColors(opposing).score}`}>
            +{betPoints}
          </p>
        </div>
      </motion.section>

      {!round.guessTimedOut && round.bet?.direction && (
        <div className="flex justify-center">
          <BetButtons spectrum={spectrum} chosen={round.bet.direction} interactive={false} />
        </div>
      )}

      <Button
        onClick={handleContinue}
        disabled={busy || round.nextRequested}
        className={theme.primaryBtn}
      >
        {busy || round.nextRequested ? '…' : 'التالي'}
      </Button>
    </>
  )
}
