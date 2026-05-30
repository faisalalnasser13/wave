import { Button, PageShell } from './ui'
import { getScores, resetToLobby, teamDisplay } from '../lib/game'
import { SCORING } from '../lib/scoring'

export default function WinnerScreen({ code, room, userId, isHost, onError, busy, setBusy }) {
  const scores = getScores(room)
  const winner = room.winner

  async function handleNewGame() {
    if (!isHost) return
    setBusy(true)
    try {
      await resetToLobby(code, userId, room)
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageShell title="موجة" subtitle={`رمز الغرفة: ${code}`}>
      <section className="rounded-xl bg-gradient-to-b from-violet-100 to-violet-50 px-6 py-10 text-center">
        <p className="text-sm font-medium text-violet-700">انتهت اللعبة!</p>
        <p className="mt-3 text-3xl font-bold text-violet-900">فاز {teamDisplay(winner)}</p>
        <p className="mt-2 text-sm text-neutral-600">
          أول فريق يصل إلى {SCORING.targetScore} نقطة
        </p>
      </section>

      <div className="flex justify-center gap-10 rounded-xl border border-neutral-200 bg-white px-6 py-6">
        <div className="text-center">
          <p className="text-sm text-neutral-500">الفريق أ</p>
          <p
            className={`text-3xl font-bold ${winner === 'a' ? 'text-sky-700' : 'text-neutral-400'}`}
          >
            {scores.a}
          </p>
        </div>
        <div className="text-center">
          <p className="text-sm text-neutral-500">الفريق ب</p>
          <p
            className={`text-3xl font-bold ${winner === 'b' ? 'text-rose-700' : 'text-neutral-400'}`}
          >
            {scores.b}
          </p>
        </div>
      </div>

      {isHost ? (
        <Button onClick={handleNewGame} disabled={busy}>
          لعبة جديدة
        </Button>
      ) : (
        <p className="text-center text-sm text-neutral-500">بانتظار المضيف لبدء لعبة جديدة…</p>
      )}
    </PageShell>
  )
}
