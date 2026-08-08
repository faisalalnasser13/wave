import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { DEFAULT_THEME } from '../categoryThemes'
import {
  lightningAverageMarkerValues,
  lightningSubmissionMarkers,
} from '../lib/guessAverage'
import { getTeamColors } from '../lib/teamColors'
import SpectrumRevealBar from './SpectrumRevealBar'
import Scoreboard from './Scoreboard'
import { Button } from './ui'
import { DUEL_DECIDER_LABEL, duelTieBreakMessage } from '../lightningRound'
import { getScores, getTargetScore, requestNextRound, teamDisplay } from '../lib/game'

export default function LightningRevealPhase({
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
  const pts = round.lightningPoints ?? { a: 0, b: 0 }
  const isDecider = round.isDecider === true
  const tieBreakMessage =
    round.lightningTieBreak && round.lightningWinner
      ? duelTieBreakMessage(
          round.lightningWinner,
          teamDisplay(round.lightningWinner, room),
          round.lightningExactGuessMatch,
        )
      : null
  const deciderWinnerMessage =
    isDecider && round.lightningWinner
      ? `فاز ${teamDisplay(round.lightningWinner, room)} باللعبة — ${DUEL_DECIDER_LABEL}`
      : null

  const submissionMarkers = useMemo(
    () => lightningSubmissionMarkers(players, round),
    [players, round],
  )
  const averageMarkers = useMemo(
    () => lightningAverageMarkerValues(round),
    [round],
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

      <div dir="ltr" className="grid grid-cols-2 gap-3">
        {['a', 'b'].map((team) => (
          <div
            key={team}
            className={`rounded-xl border px-3 py-4 text-center ${theme.card}`}
          >
            <p className="text-xs opacity-50">{teamDisplay(team, room)}</p>
            <p className="mt-1 text-2xl font-bold leading-snug">
              {round.clues?.[team]?.trim() || '—'}
            </p>
          </div>
        ))}
      </div>

      <section className={`rounded-xl border p-4 ${theme.card}`}>
        <SpectrumRevealBar
          left={spectrum.left}
          right={spectrum.right}
          submissionMarkers={submissionMarkers}
          averageMarkers={averageMarkers}
          targetCenter={round.targetCenter}
          showTarget
          animateTarget
        />
      </section>

      {deciderWinnerMessage && (
        <motion.p
          className={`rounded-xl border px-4 py-3 text-center text-lg font-bold leading-snug ${theme.revealHeader}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.35 }}
        >
          {deciderWinnerMessage}
        </motion.p>
      )}

      {tieBreakMessage && (
        <motion.p
          className={`rounded-xl border px-4 py-3 text-center text-base font-bold leading-snug ${theme.revealHeader}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.35 }}
        >
          {tieBreakMessage}
        </motion.p>
      )}

      {round.lightningClueTimeoutMessage && (
        <motion.p
          className={`rounded-xl border px-4 py-3 text-center text-base font-bold leading-snug ${theme.revealHeader}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.42, duration: 0.35 }}
        >
          {round.lightningClueTimeoutMessage}
        </motion.p>
      )}

      <motion.div
        dir="ltr"
        className={`flex justify-center gap-10 rounded-xl border px-4 py-4 ${theme.card}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.35 }}
      >
        {['a', 'b'].map((team) => (
          <div key={team} className="text-center">
            <p className="text-xs opacity-60">{teamDisplay(team, room)}</p>
            <p className={`text-4xl font-black tabular-nums ${getTeamColors(team).score}`}>
              +{pts[team] ?? 0}
            </p>
          </div>
        ))}
      </motion.div>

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
