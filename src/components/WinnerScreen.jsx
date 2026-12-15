import { TeamCrest } from './TeamCrest'
import { Arena, Totals, WaveClue } from './Arena'
import GameStatsTable from './GameStatsTable'
import { teamDisplay } from '../lib/game'

export default function WinnerScreen({ code, room, players, userId, isHost, onError }) {
  return (
    <Arena code={code} room={room} userId={userId} onError={onError}>
      <WaveClue team={room.winner} label="الفائز باللعبة">
        <div className="winner-identity">
          <TeamCrest team={room.winner} room={room} />
          <h2>{teamDisplay(room.winner, room)}</h2>
        </div>
      </WaveClue>
      <Totals room={room} />
      <GameStatsTable room={room} players={players} />
      <p className="arena-hint">{isHost ? 'ابدأ لعبة جديدة من قائمة المضيف' : 'بانتظار المضيف للعودة للردهة…'}</p>
    </Arena>
  )
}
