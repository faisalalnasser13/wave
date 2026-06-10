import { CaptainClueInput, ClueDisplay } from './CluePhase'
import SpectrumBar from './SpectrumBar'
import { isLightningCaptain } from '../lib/game'

export default function LightningCluePhase({
  round,
  spectrum,
  players,
  userId,
  theme,
  onSubmit,
  busy,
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

      <section className={`flex flex-col gap-4 rounded-xl border p-4 ${theme?.card}`}>
        <SpectrumBar
          left={spectrum.left}
          right={spectrum.right}
          targetCenter={round.targetCenter}
          showTarget={isCaptain}
        />
      </section>

      {isCaptain && !myClueDone && (
        <CaptainClueInput onSubmit={onSubmit} busy={busy} theme={theme} />
      )}
    </div>
  )
}
