import { CaptainClueInput, ClueDisplay } from './CluePhase'
import SpectrumBar from './SpectrumBar'
import { isLightningCaptain, teamDisplay } from '../lib/game'

export default function LightningCluePhase({
  round,
  spectrum,
  room,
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
  const captainA = players.find((p) => p.id === round.captains?.a)
  const captainB = players.find((p) => p.id === round.captains?.b)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 text-center text-sm">
        <p className="rounded-lg bg-neutral-700/50 px-2 py-2 text-neutral-300">
          {teamDisplay('a', room)}: {captainA?.name ?? '—'}
          {round.clueFinished?.a ? ' ✓' : ''}
        </p>
        <p className="rounded-lg bg-neutral-700/50 px-2 py-2 text-neutral-300">
          {teamDisplay('b', room)}: {captainB?.name ?? '—'}
          {round.clueFinished?.b ? ' ✓' : ''}
        </p>
      </div>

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

      {!isCaptain && (
        <p className="rounded-xl bg-neutral-700/60 px-4 py-3 text-center text-sm text-neutral-300">
          {myClueDone
            ? 'انتظر زملاءك — يبدأ التخمين عندما ينتهي القائدان'
            : 'انتظر تلميح قائد فريقك'}
        </p>
      )}
    </div>
  )
}
