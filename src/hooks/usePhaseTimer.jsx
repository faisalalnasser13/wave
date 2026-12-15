import { useEffect, useRef, useState } from 'react'
import { phaseRemainingMs } from '../lib/timers'
import {
  lightningBothTeamsLocked,
  lightningCluesReady,
  isLightningRound,
} from '../lightningRound'
import {
  beginLightningGuessing,
  beginLightningReveal,
  finalizeLightningClueOnTimeout,
  finalizeLightningGuessOnTimeout,
  revealAfterBuffer,
  shouldRunHostTimers,
} from '../lib/game'

export function useCountdown(phaseEndsAt, phaseReadyAt) {
  const [now, setNow] = useState(Date.now)
  const remainingMs = phaseRemainingMs(phaseEndsAt, phaseReadyAt, now)

  useEffect(() => {
    if (!phaseEndsAt) return

    let frame = 0
    const tick = () => {
      const time = Date.now()
      setNow(time)
      if (time < phaseEndsAt) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phaseEndsAt, phaseReadyAt])

  return {
    remainingMs,
    started: phaseReadyAt == null || now >= phaseReadyAt,
    remainingSec: Math.ceil(remainingMs / 1000),
    expired: phaseEndsAt != null && remainingMs <= 0,
  }
}

export function usePhaseExpired(endsAt) {
  const [, refresh] = useState(0)
  useEffect(() => {
    if (endsAt == null) return
    const timer = setTimeout(() => refresh(n => n + 1), Math.max(0, endsAt - Date.now()) + 1)
    return () => clearTimeout(timer)
  }, [endsAt])
  return endsAt != null && Date.now() >= endsAt
}

function useHostPhase(code, room, userId, phase, ready, advance, timeout) {
  const roomRef = useRef(room)
  roomRef.current = room
  const runHost = shouldRunHostTimers(room, userId)
  useEffect(() => {
    if (!runHost) return
    let busy = false
    const id = setInterval(async () => {
      const round = roomRef.current?.round
      if (busy || !isLightningRound(round) || round.phase !== phase) return
      const expired = round.phaseEndsAt && Date.now() >= round.phaseEndsAt
      const action = ready(round) ? advance : expired ? timeout : null
      if (!action) return
      busy = true
      try {
        await action(code, round.id)
      } catch (error) {
        console.warn('Retrying phase transition', error.code)
      } finally {
        busy = false
      }
    }, 500)
    return () => clearInterval(id)
  }, [code, runHost, phase, ready, advance, timeout])
}

export function useHostCluePhase(code, room, userId) {
  useHostPhase(code, room, userId, 'clue', lightningCluesReady,
    beginLightningGuessing, finalizeLightningClueOnTimeout)
}

export function useHostGuessingPhase(code, room, userId) {
  useHostPhase(code, room, userId, 'guessing', lightningBothTeamsLocked,
    beginLightningReveal, finalizeLightningGuessOnTimeout)
}

export function useHostRoundEnd(code, room, userId) {
  const endsAt = room?.round?.phase === 'ending' ? room.round.phaseEndsAt : null
  const runHost = shouldRunHostTimers(room, userId)
  useEffect(() => {
    if (!runHost || !endsAt) return
    let stopped = false
    const show = async () => {
      try {
        await revealAfterBuffer(code)
      } catch (error) {
        console.warn('Retrying reveal', error.code)
      }
      if (!stopped) timer = setTimeout(show, 500)
    }
    let timer = setTimeout(show, Math.max(0, endsAt - Date.now()))
    return () => { stopped = true; clearTimeout(timer) }
  }, [code, endsAt, runHost])
}
