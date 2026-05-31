import { get, onDisconnect, onValue, ref, runTransaction, set, update } from 'firebase/database'
import { db } from '../firebase'
import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from './roomCode'
import { scoreBand, isBetCorrect, SCORING, getWinner } from './scoring'
import { DEFAULT_TIMERS, normalizeTimers, phaseEndTimestamp } from './timers'
import { SPECTRUMS } from '../words'

function playerRef(code, uid) {
  return ref(db, `game/${code}/players/${uid}`)
}

function roomRef(code) {
  return ref(db, `game/${code}`)
}

function roundRef(code) {
  return ref(db, `game/${code}/round`)
}

function dialRef(code, uid) {
  return ref(db, `game/${code}/round/dials/${uid}`)
}

function initialDials(eligible) {
  return Object.fromEntries(eligible.map((p) => [p.id, 50]))
}

function isEligibleGuesser(room, uid) {
  const round = room?.round
  const player = room?.players?.[uid]
  if (!round || !player || round.phase !== 'guessing') return false
  if (player.team !== round.activeTeam || uid === round.captainId) return false
  return true
}

function teamPlayersSorted(players, team) {
  return players.filter((p) => p.team === team).sort((a, b) => a.id.localeCompare(b.id))
}

function nextCaptainId(players, team, previousCaptainId) {
  const teamPlayers = teamPlayersSorted(players, team)
  if (teamPlayers.length === 0) {
    throw new Error('لا يوجد لاعبون في الفريق')
  }
  if (!previousCaptainId) {
    return teamPlayers[0].id
  }
  const idx = teamPlayers.findIndex((p) => p.id === previousCaptainId)
  const nextIdx = idx === -1 ? 0 : (idx + 1) % teamPlayers.length
  return teamPlayers[nextIdx].id
}

function pickCaptain(players, team) {
  return nextCaptainId(players, team, null)
}

function pickSpectrum(usedSpectrums = {}) {
  let pool = usedSpectrums ?? {}
  let used = new Set(Object.keys(pool).map(Number))
  let available = SPECTRUMS.map((_, index) => index).filter((i) => !used.has(i))
  if (available.length === 0) {
    pool = {}
    used = new Set()
    available = SPECTRUMS.map((_, index) => index)
  }
  const index = available[Math.floor(Math.random() * available.length)]
  return { index, spectrum: SPECTRUMS[index], usedSpectrums: { ...pool, [index]: true } }
}

/** Pick a replacement spectrum; keeps current + new marked used (reshuffles when pool exhausted). */
function pickAlternativeSpectrum(usedSpectrums, currentIndex) {
  const current = Number(currentIndex)
  let pool = { ...(usedSpectrums ?? {}), [current]: true }
  let used = new Set(Object.keys(pool).map(Number))
  let available = SPECTRUMS.map((_, i) => i).filter((i) => !used.has(i))

  if (available.length === 0) {
    pool = { [current]: true }
    available = SPECTRUMS.map((_, i) => i).filter((i) => i !== current)
  }

  const index = available[Math.floor(Math.random() * available.length)]
  return { index, spectrum: SPECTRUMS[index], usedSpectrums: { ...pool, [index]: true } }
}

function playersFromRoom(room) {
  return Object.entries(room.players ?? {}).map(([id, player]) => ({ id, ...player }))
}

export function opposingTeam(team) {
  return team === 'a' ? 'b' : 'a'
}

export function getOpposingTeam(room) {
  return opposingTeam(room.round.activeTeam)
}

export function eligibleGuessers(players, activeTeam, captainId) {
  return players.filter((p) => p.team === activeTeam && p.id !== captainId)
}

function buildRoundSetup(players, activeTeam, usedSpectrums, timers, previousCaptainId) {
  const t = normalizeTimers(timers)
  const { index, spectrum, usedSpectrums: nextUsed } = pickSpectrum(usedSpectrums)
  return {
    round: {
      activeTeam,
      captainId: nextCaptainId(players, activeTeam, previousCaptainId),
      phase: 'clue',
      left: spectrum.left,
      right: spectrum.right,
      spectrumIndex: index,
      spectrumSwapped: false,
      targetCenter: Math.floor(Math.random() * 101),
      clue: '',
      clueFinished: null,
      guesserId: null,
      dials: null,
      guess: null,
      submitRequested: null,
      bet: null,
      betLocked: null,
      nextRequested: null,
      phaseEndsAt: phaseEndTimestamp(t.clueSec),
    },
    usedSpectrums: nextUsed,
  }
}

export async function createGame(uid, name) {
  const trimmedName = name.trim()
  if (!trimmedName) {
    throw new Error('أدخل اسمك')
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    const code = generateRoomCode()
    const result = await runTransaction(roomRef(code), (current) => {
      if (current !== null) {
        return undefined
      }
      return {
        status: 'lobby',
        timers: DEFAULT_TIMERS,
        scores: { a: 0, b: 0 },
        players: {
          [uid]: { name: trimmedName, isHost: true, team: null },
        },
      }
    })

    if (result.committed) {
      registerPlayerPresence(code, uid)
      return code
    }
  }

  throw new Error('تعذّر إنشاء الغرفة، حاول مرة أخرى')
}

export async function joinGame(code, uid, name) {
  const trimmedCode = normalizeRoomCode(code)
  const trimmedName = name.trim()

  if (!isValidRoomCode(trimmedCode)) {
    throw new Error('رمز الغرفة غير صالح (4 أحرف أو أرقام)')
  }
  if (!trimmedName) {
    throw new Error('أدخل اسمك')
  }

  const snapshot = await get(roomRef(trimmedCode))
  if (!snapshot.exists()) {
    throw new Error('الغرفة غير موجودة')
  }

  const room = snapshot.val()
  if (room.status === 'finished') {
    throw new Error('انتهت اللعبة — انتظر المضيف لبدء لعبة جديدة')
  }

  const existing = room.players?.[uid]
  if (existing) {
    await update(playerRef(trimmedCode, uid), { name: trimmedName })
    registerPlayerPresence(trimmedCode, uid)
    return trimmedCode
  }

  await set(playerRef(trimmedCode, uid), {
    name: trimmedName,
    isHost: false,
    team: null,
  })

  registerPlayerPresence(trimmedCode, uid)
  return trimmedCode
}

export async function setPlayerTeam(code, uid, team) {
  await update(playerRef(code, uid), { team: team ?? null })
  await syncGuesserDial(code, uid)
}

/** Add a dial for a guesser who joins mid-round during guessing. */
async function syncGuesserDial(code, uid) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) return

  const room = snap.val()
  const round = room.round
  if (room.status !== 'playing' || !round || round.phase !== 'guessing' || round.guess != null) {
    return
  }

  const player = room.players?.[uid]
  if (!player || player.team !== round.activeTeam || uid === round.captainId) return
  if (round.dials?.[uid] != null) return

  await set(dialRef(code, uid), 50)
}

export async function setRoomTimers(code, timers) {
  await update(roomRef(code), { timers: normalizeTimers(timers) })
}

export async function startGame(code, players, timers) {
  const { round, usedSpectrums } = buildRoundSetup(players, 'a', {}, timers, null)
  await update(roomRef(code), {
    status: 'playing',
    scores: { a: 0, b: 0 },
    usedSpectrums,
    lastCaptain: { a: round.captainId, b: null },
    winner: null,
    round,
  })
}

/** Host-only: clue phase → guessing. */
export async function beginGuessing(code, room) {
  const t = normalizeTimers(room.timers)
  const players = playersFromRoom(room)
  const { captainId, activeTeam } = room.round
  const eligible = eligibleGuessers(players, activeTeam, captainId)

  await update(roundRef(code), {
    phase: 'guessing',
    phaseEndsAt: phaseEndTimestamp(t.guessSec),
    clueFinished: null,
    guesserId: null,
    dials: initialDials(eligible),
    guess: null,
    submitRequested: null,
  })
}

export async function submitClue(code, clue) {
  const trimmed = clue.trim().slice(0, 40)
  if (!trimmed) {
    throw new Error('أدخل تلميحاً')
  }
  await update(roundRef(code), { clue: trimmed, clueFinished: true })
}

/** Captain-only: swap spectrum pair once per turn (clue phase, before hint submitted). */
export async function swapCaptainSpectrum(code, uid) {
  const result = await runTransaction(roomRef(code), (data) => {
    const round = data?.round
    if (!round || round.phase !== 'clue') return undefined
    if (round.captainId !== uid) return undefined
    if (round.spectrumSwapped) return undefined
    if (round.clue?.trim()) return undefined
    if (round.spectrumIndex == null) return undefined

    const { index, spectrum, usedSpectrums } = pickAlternativeSpectrum(
      data.usedSpectrums || {},
      round.spectrumIndex,
    )

    return {
      ...data,
      usedSpectrums,
      round: {
        ...round,
        left: spectrum.left,
        right: spectrum.right,
        spectrumIndex: index,
        targetCenter: Math.floor(Math.random() * 101),
        spectrumSwapped: true,
      },
    }
  })

  if (!result.committed) {
    throw new Error('لا يمكن تغيير الكلمات الآن')
  }
}

export async function skipClueToNextTeam(code, room) {
  const players = playersFromRoom(room)
  const nextTeam = opposingTeam(room.round.activeTeam)
  const usedSpectrums = room.usedSpectrums || {}
  const prevCaptain = room.lastCaptain?.[nextTeam] ?? null
  const { round, usedSpectrums: nextUsed } = buildRoundSetup(
    players,
    nextTeam,
    usedSpectrums,
    room.timers,
    prevCaptain,
  )

  await update(roomRef(code), {
    usedSpectrums: nextUsed,
    lastCaptain: { ...(room.lastCaptain ?? {}), [nextTeam]: round.captainId },
    round,
  })
}

/** Eligible guesser writes their own dial position. */
export async function setDial(code, uid, value, room) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)))
  if (!isEligibleGuesser(room, uid)) return
  if (room.round.guess != null) return
  await set(dialRef(code, uid), clamped)
}

/** First submit wins — locks guess and moves to betting. */
export async function submitGuess(code, uid) {
  const result = await runTransaction(roomRef(code), (data) => {
    const round = data?.round
    if (!round || round.phase !== 'guessing' || round.guess != null) {
      return undefined
    }

    const player = data.players?.[uid]
    if (!player || player.team !== round.activeTeam || uid === round.captainId) {
      return undefined
    }

    const dial = round.dials?.[uid] ?? 50
    const points = scoreBand(dial, round.targetCenter)
    const team = round.activeTeam
    const scores = data.scores ?? { a: 0, b: 0 }
    const t = normalizeTimers(data.timers)

    return {
      ...data,
      scores: {
        a: scores.a ?? 0,
        b: scores.b ?? 0,
        [team]: (scores[team] ?? 0) + points,
      },
      round: {
        ...round,
        guesserId: uid,
        guess: dial,
        lastPoints: points,
        phase: 'betting',
        phaseEndsAt: phaseEndTimestamp(t.guessSec),
        submitRequested: null,
        bet: null,
        betLocked: null,
      },
    }
  })

  if (!result.committed) {
    throw new Error('سبق أحد بالتأكيد أو انتهت مرحلة التخمين')
  }
}

/** Host-only: guess timer expired with no submit — uses lone remaining dial if only one. */
export async function finalizeGuessOnTimeout(code, room) {
  const round = room.round
  if (round.phase !== 'guessing' || round.guess != null) return

  const t = normalizeTimers(room.timers)
  const players = playersFromRoom(room)
  const eligible = eligibleGuessers(players, round.activeTeam, round.captainId)
  const activeDials = eligible
    .map((p) => ({ id: p.id, value: round.dials?.[p.id] }))
    .filter((d) => d.value != null)

  let guess = 50
  let guesserId = null
  let lastPoints = 0
  let scoresUpdate = null

  if (activeDials.length === 1) {
    guess = activeDials[0].value
    guesserId = activeDials[0].id
    lastPoints = scoreBand(guess, round.targetCenter)
    const team = round.activeTeam
    const scores = room.scores ?? { a: 0, b: 0 }
    scoresUpdate = {
      a: scores.a ?? 0,
      b: scores.b ?? 0,
      [team]: (scores[team] ?? 0) + lastPoints,
    }
  }

  const payload = {
    round: {
      ...round,
      guess,
      guesserId,
      lastPoints,
      phase: 'betting',
      phaseEndsAt: phaseEndTimestamp(t.guessSec),
      submitRequested: null,
      bet: null,
      betLocked: null,
    },
  }

  if (scoresUpdate) {
    await update(roomRef(code), { scores: scoresUpdate, round: payload.round })
  } else {
    await update(roundRef(code), payload)
  }
}

function betRef(code) {
  return ref(db, `game/${code}/round/bet`)
}

/** Opposing team submits bet direction: "left" | "right". First write wins. */
export async function submitBet(code, uid, direction, room) {
  const opposing = getOpposingTeam(room)
  const player = room.players?.[uid]
  if (!player || player.team !== opposing) {
    throw new Error('فقط الفريق المنافس يراهن')
  }
  if (direction !== 'left' && direction !== 'right') {
    throw new Error('اتجاه غير صالح')
  }

  const result = await runTransaction(betRef(code), (current) => {
    if (current?.direction) {
      return undefined
    }
    return { direction }
  })

  if (!result.committed) {
    throw new Error('سبق أحدهم بالرهان')
  }

  await update(roundRef(code), { betLocked: true })
  await tryBeginReveal(code)
}

function bettingShouldReveal(round) {
  if (round.phase !== 'betting') return false
  const expired = round.phaseEndsAt != null && Date.now() >= round.phaseEndsAt
  return Boolean(round.betLocked) || expired
}

function revealPayload(data) {
  const round = data.round
  const guess = round.guess ?? 50
  const target = round.targetCenter
  const activeTeam = round.activeTeam
  const opposing = opposingTeam(activeTeam)
  const bandPoints = round.lastPoints ?? scoreBand(guess, target)
  const betDirection = round.bet?.direction ?? null

  let betPoints = 0
  let betCorrect = false
  if (betDirection && isBetCorrect(betDirection, guess, target)) {
    betPoints = SCORING.oppositeBetPoints
    betCorrect = true
  }

  const scores = data.scores ?? { a: 0, b: 0 }

  return {
    ...data,
    scores: {
      a: scores.a ?? 0,
      b: scores.b ?? 0,
      [opposing]: (scores[opposing] ?? 0) + betPoints,
    },
    round: {
      ...round,
      phase: 'reveal',
      phaseEndsAt: null,
      nextRequested: null,
      bandPoints,
      betPoints,
      betCorrect,
    },
  }
}

/** Submit or timer → reveal (any client; transaction prevents races). */
export async function tryBeginReveal(code) {
  const result = await runTransaction(roomRef(code), (data) => {
    if (!data?.round || !bettingShouldReveal(data.round)) {
      return undefined
    }
    return revealPayload(data)
  })
  return result.committed
}

/** Submit or timer → next round or game over (any client; transaction prevents races). */
export async function tryStartNextRound(code) {
  const result = await runTransaction(roomRef(code), (data) => {
    if (!data?.round || data.round.phase !== 'reveal') {
      return undefined
    }
    if (!data.round.nextRequested) {
      return undefined
    }

    const scores = { a: data.scores?.a ?? 0, b: data.scores?.b ?? 0 }
    const winner = getWinner(scores)
    if (winner) {
      return {
        ...data,
        status: 'finished',
        winner,
        round: null,
      }
    }

    const players = Object.entries(data.players ?? {}).map(([id, p]) => ({ id, ...p }))
    const nextTeam = opposingTeam(data.round.activeTeam)
    const usedSpectrums = data.usedSpectrums || {}
    const prevCaptain = data.lastCaptain?.[nextTeam] ?? null
    const { round, usedSpectrums: nextUsed } = buildRoundSetup(
      players,
      nextTeam,
      usedSpectrums,
      data.timers,
      prevCaptain,
    )

    return {
      ...data,
      usedSpectrums: nextUsed,
      lastCaptain: { ...(data.lastCaptain ?? {}), [nextTeam]: round.captainId },
      round,
    }
  })
  return result.committed
}

/** Host-only: reset game back to lobby. */
export async function resetToLobby(code, uid, room) {
  const host = room.players?.[uid]
  if (!host?.isHost) {
    throw new Error('المضيف فقط')
  }

  const updates = {
    status: 'lobby',
    scores: { a: 0, b: 0 },
    usedSpectrums: null,
    lastCaptain: null,
    winner: null,
    round: null,
  }

  await update(roomRef(code), updates)

  const teamResets = {}
  for (const id of Object.keys(room.players ?? {})) {
    teamResets[`players/${id}/team`] = null
  }
  if (Object.keys(teamResets).length > 0) {
    await update(roomRef(code), teamResets)
  }
}

/** Any player taps continue after reveal. */
export async function requestNextRound(code) {
  await update(roundRef(code), { nextRequested: true })
  await tryStartNextRound(code)
}

/** @deprecated use tryBeginReveal */
export async function beginReveal(code, room) {
  return tryBeginReveal(code)
}

/** @deprecated use tryStartNextRound */
export async function startNextRound(code, room) {
  return tryStartNextRound(code)
}

/** Lowest-uid player runs timers when the host is disconnected. */
export function shouldRunHostTimers(room, uid) {
  if (!room?.players?.[uid]) return false
  const ids = Object.keys(room.players).sort()
  const hostId = ids.find((id) => room.players[id].isHost)
  if (hostId && room.players[hostId]) {
    return hostId === uid
  }
  return ids[0] === uid
}

export function registerPlayerPresence(code, uid) {
  onDisconnect(playerRef(code, uid)).remove()
}

function finalizeGuessingNoGuessers(data, round, t) {
  return {
    ...data,
    round: {
      ...round,
      guess: 50,
      guesserId: null,
      lastPoints: 0,
      phase: 'betting',
      phaseEndsAt: phaseEndTimestamp(t.guessSec),
      submitRequested: null,
      bet: null,
      betLocked: null,
    },
  }
}

/** Fix missing host/captain and ghost dials after player leaves. */
export async function reconcileRoom(code) {
  await runTransaction(roomRef(code), (data) => {
    if (!data?.players) return undefined

    const playerIds = Object.keys(data.players)
    if (playerIds.length === 0) return undefined

    let next = { ...data, players: { ...data.players } }
    let round = next.round ? { ...next.round } : null
    let changed = false
    const t = normalizeTimers(next.timers)

    const hostId = playerIds.find((id) => next.players[id].isHost)
    if (!hostId || !next.players[hostId]) {
      const newHost = [...playerIds].sort()[0]
      for (const id of playerIds) {
        next.players[id] = { ...next.players[id], isHost: id === newHost }
      }
      changed = true
    }

    if (!round) return changed ? next : undefined

    const players = playersFromRoom({ players: next.players })

    if (round.captainId && !playerIds.includes(round.captainId)) {
      try {
        const newCaptain = nextCaptainId(players, round.activeTeam, round.captainId)
        round = { ...round, captainId: newCaptain }
        changed = true
      } catch {
        // active team empty — skip turn on next host tick
      }
    }

    if (round.phase === 'guessing' && round.dials) {
      const dials = { ...round.dials }
      for (const id of Object.keys(dials)) {
        if (!playerIds.includes(id)) {
          delete dials[id]
          changed = true
        }
      }
      round = { ...round, dials }
    }

    if (round.phase === 'guessing' && round.guess == null) {
      const eligible = eligibleGuessers(players, round.activeTeam, round.captainId)
      const dials = { ...(round.dials ?? {}) }
      let dialsChanged = false
      for (const p of eligible) {
        if (dials[p.id] == null) {
          dials[p.id] = 50
          dialsChanged = true
        }
      }
      if (dialsChanged) {
        round = { ...round, dials }
        changed = true
      }
      if (eligible.length === 0) {
        return finalizeGuessingNoGuessers({ ...next, round }, round, t)
      }
    }

    if (!changed) return undefined
    return { ...next, round }
  })
}

export function subscribeToRoom(code, callback, onError) {
  return onValue(
    roomRef(code),
    (snapshot) => {
      callback(snapshot.exists() ? snapshot.val() : null)
    },
    onError,
  )
}

export function teamDisplay(team) {
  if (team === 'a') return 'الفريق أ'
  if (team === 'b') return 'الفريق ب'
  return team
}

export function getRoomTimers(room) {
  return normalizeTimers(room?.timers)
}

export function getScores(room) {
  return { a: room?.scores?.a ?? 0, b: room?.scores?.b ?? 0 }
}
