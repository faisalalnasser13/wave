import { getCategoryLabel, isCategoryRound } from '../categoryRounds'
import { isLightningRound } from '../lightningRound'
import { usesAverageGuessing } from './guessAverage'
import {
  eligibleGuessers,
  getOpposingTeam,
  isLightningCaptain,
  lightningEligibleGuessers,
  teamDisplay,
} from './game'

export function getPhaseStatus(round, room, players, userId) {
  if (!round) return null

  const me = players.find((p) => p.id === userId)
  const captain = players.find((p) => p.id === round.captainId)
  const activeTeam = round.activeTeam
  const opposing = room ? getOpposingTeam(room) : null
  const categoryLabel = getCategoryLabel(round)
  const categoryRound = isCategoryRound(round)
  const lightningRound = isLightningRound(round)
  const categoryPrefix = categoryRound ? 'جولة الفئة — ' : ''
  const lightningPrefix = lightningRound ? 'جولة البرق — ' : ''

  if (lightningRound) {
    const captainA = players.find((p) => p.id === round.captains?.a)
    const captainB = players.find((p) => p.id === round.captains?.b)
    const myCaptainTeam = me?.team && round.captains?.[me.team] === userId

    switch (round.phase) {
      case 'clue': {
        const isCaptain = isLightningCaptain(round, userId)
        const myDone = me?.team ? round.clueFinished?.[me.team] : false
        let instruction = 'انتظر تلميحات القائدين…'
        if (isCaptain && !myDone) {
          instruction = 'أنت القائد — أعطِ تلميحاً ثم اضغط «انتهيت»'
        } else if (isCaptain && myDone) {
          instruction = 'بانتظار القائد الآخر…'
        } else if (round.clueFinished?.a && round.clueFinished?.b) {
          instruction = 'جاري الانتقال للتخمين…'
        }
        return {
          phaseLabel: `${lightningPrefix}مرحلة التلميح`,
          turnLabel: `قائدا ${teamDisplay('a', room)} و${teamDisplay('b', room)}`,
          instruction,
          timerLabel: 'الوقت المتبقي للتلميح',
          tone: 'violet',
        }
      }
      case 'guessing': {
        const teamLocked = me?.team ? round.teamGuesses?.[me.team] != null : false
        const otherTeam = me?.team === 'a' ? 'b' : 'a'
        const otherLocked = round.teamGuesses?.[otherTeam] != null
        const isCaptain = myCaptainTeam
        const teamEligible = me?.team
          ? lightningEligibleGuessers(players, round).filter((p) => p.team === me.team)
          : []
        const teamMulti = usesAverageGuessing(teamEligible.length)
        const teamSubs = me?.team ? round.teamGuessSubmissions?.[me.team] ?? {} : {}
        const hasSubmitted = teamSubs[userId] != null

        let instruction = 'تابع حركة المخمّنين من الفريقين…'
        if (me?.team && !isCaptain && !teamLocked && !hasSubmitted) {
          instruction = teamMulti
            ? 'اسحب دبوسك ثم «تأكيد» — يُحتسب متوسط فريقك'
            : 'اسحب دبوسك ثم «تأكيد»'
        } else if (me?.team && hasSubmitted && !teamLocked) {
          instruction = 'تم تأكيدك — بانتظار بقية فريقك'
        } else if (teamLocked && !otherLocked) {
          instruction = `تم تأكيد ${teamDisplay(me.team, room)} — بانتظار الفريق الآخر`
        } else if (teamLocked && otherLocked) {
          instruction = 'جاري الكشف…'
        } else if (isCaptain) {
          instruction = 'شاهد تخمينات الفريقين'
        }
        return {
          phaseLabel: `${lightningPrefix}مرحلة التخمين`,
          turnLabel: 'الفريقان يخمّنان معاً',
          instruction,
          timerLabel: 'الوقت المتبقي للتخمين',
          tone: 'violet',
        }
      }
      case 'reveal':
        return {
          phaseLabel: `${lightningPrefix}كشف النتيجة`,
          turnLabel: `قائدا: ${captainA?.name ?? '—'} و ${captainB?.name ?? '—'}`,
          instruction: 'راجع النقاط ثم اضغط «الجولة التالية»',
          timerLabel: null,
          tone: 'violet',
        }
      default:
        return null
    }
  }

  switch (round.phase) {
    case 'clue': {
      const isCaptain = round.captainId === userId
      const clueDone = Boolean(round.clue?.trim())
      let instruction = 'انتظر التلميح…'
      if (isCaptain && !clueDone && categoryRound) {
        instruction = `جولة خاصة — أعطِ تلميحاً من فئة «${categoryLabel}»`
      } else if (isCaptain && !clueDone) {
        instruction = 'أعطِ تلميحاً واحداً ثم اضغط «انتهيت»'
      } else if (isCaptain && clueDone) instruction = 'جاري الانتقال للتخمين…'
      else if (clueDone) instruction = 'شاهد التلميح — يبدأ التخمين قريباً'
      return {
        phaseLabel: `${categoryPrefix}مرحلة التلميح`,
        turnLabel: `دور ${teamDisplay(activeTeam, room)} — القائد: ${captain?.name ?? '—'}`,
        instruction,
        timerLabel: 'الوقت المتبقي للتلميح',
        tone: 'violet',
      }
    }
    case 'guessing': {
      const eligible = eligibleGuessers(players, activeTeam, round.captainId)
      const multi = usesAverageGuessing(eligible.length)
      const subs = round.guessSubmissions ?? {}
      const hasSubmitted = subs[userId] != null
      const canGuess =
        eligible.some((p) => p.id === userId) && round.guess == null && !hasSubmitted

      let instruction = 'تابع حركة المخمّنين…'
      if (canGuess && multi) {
        instruction = 'اسحب دبوسك ثم «تأكيد» — يُحتسب متوسط التأكيدات'
      } else if (canGuess) {
        instruction = 'اسحب دبوسك ثم «تأكيد»'
      } else if (me?.team === activeTeam && hasSubmitted && round.guess == null) {
        instruction = 'تم تأكيدك — بانتظار زملائك'
      } else if (me?.team === activeTeam) {
        instruction = 'انتظر تأكيد زملائك — يظهر الزر للمخمّنين'
      } else if (me?.team === opposing) {
        instruction = 'استعد للرهان بعد التخمين'
      }
      return {
        phaseLabel: `${categoryPrefix}مرحلة التخمين`,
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
        phaseLabel: `${categoryPrefix}مرحلة الرهان`,
        turnLabel: `دور ${teamDisplay(opposing, room)} للرهان`,
        instruction,
        timerLabel: 'الوقت المتبقي للرهان',
        tone: 'amber',
      }
    }
    case 'reveal':
      return {
        phaseLabel: `${categoryPrefix}كشف النتيجة`,
        turnLabel: `انتهت جولة ${teamDisplay(activeTeam, room)}`,
        instruction: 'راجع النقاط ثم اضغط «الجولة التالية»',
        timerLabel: null,
        tone: 'violet',
      }
    default:
      return null
  }
}
