import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { DEFAULT_THEME } from '../categoryThemes'
import {
  lightningAverageMarkerValues,
  lightningSubmissionMarkers,
} from '../lib/guessAverage'
import SpectrumRevealBar from './SpectrumRevealBar'
import Scoreboard from './Scoreboard'
import { Button } from './ui'
import {
  getScores,
  getTargetScore,
  requestNextRound,
  teamDisplay,
} from '../lib/game'
import { getGuesserMarkerColor } from '../lib/teamColors'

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
  const captainA = players.find((p) => p.id === round.captains?.a)
  const captainB = players.find((p) => p.id === round.captains?.b)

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
        <p className={`mt-1 text-sm ${theme.revealHeaderSub}`}>
          الأقرب للهدف يفوز بـ ٢ نقطة — لا رهان في جولة البرق
        </p>
      </motion.section>

      <section className={`flex flex-col gap-3 rounded-xl border p-4 ${theme.card}`}>
        <h2 className="text-center text-lg font-semibold">تلميحات القادة</h2>
        <div className="grid grid-cols-2 gap-3">
          {['a', 'b'].map((team) => {
            const clue = round.clues?.[team]
            const captain = team === 'a' ? captainA : captainB
            return (
              <div
                key={team}
                className="rounded-xl bg-neutral-700/50 px-3 py-3 text-center"
              >
                <p className="text-xs text-neutral-400">{teamDisplay(team, room)}</p>
                <p className="text-sm text-neutral-300">{captain?.name ?? '—'}</p>
                <p className="mt-1 text-lg font-bold text-orange-100">
                  {clue?.trim() || '—'}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      <section className={`flex flex-col gap-4 rounded-xl border p-4 ${theme.card}`}>
        <h2 className="text-center text-lg font-semibold">النتيجة</h2>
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

      <motion.section
        className={`flex flex-col gap-2 rounded-xl border p-4 text-center ${theme.card}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.85, duration: 0.4 }}
      >
        <h3 className="font-semibold">نقاط جولة البرق</h3>
        {['a', 'b'].map((team) => {
          const g = round.teamGuesses?.[team]
          const guesser = g?.guesserId ? players.find((p) => p.id === g.guesserId) : null
          const won = round.lightningWinner === team
          return (
            <p key={team}>
              {teamDisplay(team, room)}:{' '}
              <span className={`font-bold ${theme.scoreAccent}`}>{pts[team] ?? 0}</span>
              {won && <span className="text-sm text-orange-300"> — الأقرب ✓</span>}
              {g?.averageUsed && (
                <span className="text-sm text-neutral-400"> — متوسط الفريق</span>
              )}
              {guesser && !g?.averageUsed && (
                <span className={`text-sm ${getGuesserMarkerColor(team, 0).text}`}>
                  {' '}
                  — {guesser.name}
                </span>
              )}
            </p>
          )
        })}
        {round.lightningWinner == null && (
          <p className="text-sm text-neutral-400">تعادل — لا نقاط</p>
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
