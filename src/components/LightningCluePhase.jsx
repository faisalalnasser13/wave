import { DUEL_DECIDER_SCORING_HINT, DUEL_SCORING_HINT } from '../lightningRound'
import { isLightningCaptain } from '../lib/game'
import { CaptainClueInput, ClueDisplay } from './CluePhase'
import SpectrumBar from './SpectrumBar'

export default function LightningCluePhase({
  round,
  spectrum,
  players,
  userId,
  theme,
  onSubmit,
  busy,
  isDecider = false,
}) {
  const me = players.find((p) => p.id === userId)
  const isCaptain = isLightningCaptain(round, userId)
  const myTeam = me?.team
  const myClue = myTeam ? round.clues?.[myTeam] : ''
  const myClueDone = myTeam ? round.clueFinished?.[myTeam] : false
  return (
    <div className="flex flex-col gap-4">
      {myTeam && myClueDone && (
        <ClueDisplay clue={myClue} visible theme={theme} />
      )}

      <section className={`flex flex-col gap-3 rounded-xl border p-4 ${theme?.card}`}>
        <SpectrumBar
          left={spectrum.left}
          right={spectrum.right}
          targetCenter={round.targetCenter}
          showTarget={isCaptain}
        />
        <p className={`text-center text-sm ${theme?.pageSubtitle ?? 'text-neutral-500'}`}>
          {isDecider ? DUEL_DECIDER_SCORING_HINT : DUEL_SCORING_HINT}
        </p>
      </section>

      {isCaptain && !myClueDone && (
        <CaptainClueInput onSubmit={onSubmit} busy={busy} theme={theme} />
      )}
    </div>
  )
}
