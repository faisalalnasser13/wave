import { getOpposingTeam, teamDisplay } from './game'

export function getPhaseStatus(round, room, players, userId) {
  if (!round) return null

  const me = players.find((p) => p.id === userId)
  const captain = players.find((p) => p.id === round.captainId)
  const activeTeam = round.activeTeam
  const opposing = room ? getOpposingTeam(room) : null

  switch (round.phase) {
    case 'clue': {
      const isCaptain = round.captainId === userId
      const clueDone = Boolean(round.clue?.trim())
      let instruction = 'انتظر التلميح…'
      if (isCaptain && !clueDone) instruction = 'أعطِ تلميحاً واحداً ثم اضغط «انتهيت»'
      else if (isCaptain && clueDone) instruction = 'جاري الانتقال للتخمين…'
      else if (clueDone) instruction = 'شاهد التلميح — يبدأ التخمين قريباً'
      return {
        phaseLabel: 'مرحلة التلميح',
        turnLabel: `دور ${teamDisplay(activeTeam, room)} — القائد: ${captain?.name ?? '—'}`,
        instruction,
        timerLabel: 'الوقت المتبقي للتلميح',
        tone: 'violet',
      }
    }
    case 'guessing': {
      const eligible = players.filter((p) => p.team === activeTeam && p.id !== round.captainId)
      const canGuess = eligible.some((p) => p.id === userId) && round.guess == null
      const submitter = players.find((p) => p.id === round.submitRequested)
      let instruction = 'تابع حركة المخمّنين…'
      if (canGuess && submitter && submitter.id !== userId) {
        instruction = `${submitter.name} يؤكد — يمكنك التأكيد أيضاً`
      } else if (canGuess) {
        instruction = 'اسحب دبوسك ثم «تأكيد» — أول تأكيد يُحتسب'
      } else if (me?.team === activeTeam) {
        instruction = 'انتظر تأكيد زملائك — يظهر الزر للمخمّنين'
      } else if (me?.team === opposing) {
        instruction = 'استعد للرهان بعد التخمين'
      }
      return {
        phaseLabel: 'مرحلة التخمين',
        turnLabel: `دور ${teamDisplay(activeTeam, room)}`,
        instruction,
        timerLabel: 'الوقت المتبقي للتخمين',
        tone: 'violet',
      }
    }
    case 'betting': {
      const onOpposing = me?.team === opposing
      const betPlaced = Boolean(round.bet?.direction)
      let instruction = 'انتظر رهان الفريق المنافس…'
      if (onOpposing && !betPlaced) instruction = 'أين الهدف بالنسبة للتخمين؟'
      else if (onOpposing && betPlaced) instruction = 'تم الرهان — جاري الكشف…'
      return {
        phaseLabel: 'مرحلة الرهان',
        turnLabel: `دور ${teamDisplay(opposing, room)} للرهان`,
        instruction,
        timerLabel: 'الوقت المتبقي للرهان',
        tone: 'amber',
      }
    }
    case 'reveal':
      return {
        phaseLabel: 'كشف النتيجة',
        turnLabel: `انتهت جولة ${teamDisplay(activeTeam, room)}`,
        instruction: 'راجع النقاط ثم اضغط «الجولة التالية»',
        timerLabel: null,
        tone: 'violet',
      }
    default:
      return null
  }
}
