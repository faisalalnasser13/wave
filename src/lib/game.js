import { get, onDisconnect, onValue, ref, remove, runTransaction, set, update } from 'firebase/database'
import { db } from '../firebase'
import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from './roomCode'
import { scoreBand, isBetCorrect, SCORING, getWinner, normalizeTargetScore, DEFAULT_TARGET_SCORE } from './scoring'
import { DEFAULT_TIMERS, normalizeTimers, phaseTimerFields } from './timers'
import { randomTeamNames } from './teamNames'
import { SPECTRUMS } from '../words'
import { BUILD_INFO } from '../buildInfo'

/** Keep players in room after brief mobile background disconnects. */
export const PRESENCE_GRACE_MS = 3 * 60 * 1000

function teamNamesUpdate(names) {
  return { 'teamNames/a': names.a, 'teamNames/b': names.b }
}

export function hasTeamNames(room) {
  return Boolean(room?.teamNames?.a && room?.teamNames?.b)
}

/** Host backfills names for rooms created before this feature. */
export async function ensureTeamNames(code, uid, room) {
  if (hasTeamNames(room)) return
  if (!room?.players?.[uid]?.isHost) return
  await update(roomRef(code), teamNamesUpdate(randomTeamNames()))
}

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

/** Canonical word pair for a round — always derive from spectrumIndex when set. */
export function getRoundSpectrum(round) {
  const idx = round?.spectrumIndex
  if (idx != null && SPECTRUMS[idx]) {
    const s = SPECTRUMS[idx]
    return { left: s.left, right: s.right, index: idx }
  }
  return {
    left: round?.left ?? '',
    right: round?.right ?? '',
    index: idx ?? null,
  }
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
  const pick = available[Math.floor(Math.random() * available.length)]
  const spectrum = SPECTRUMS[pick]
  return {
    index: pick,
    spectrum,
    usedSpectrums: { ...pool, [pick]: true },
  }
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

function buildRoundSetup(players, activeTeam, usedSpectrums, timers, previousCaptainId, previousRoundSeq = 0) {
  const t = normalizeTimers(timers)
  const { index, spectrum, usedSpectrums: nextUsed } = pickSpectrum(usedSpectrums)
  return {
    round: {
      roundSeq: previousRoundSeq + 1,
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
      betLockedAt: null,
      nextRequested: null,
      ...phaseTimerFields(t.clueSec),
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
      const names = randomTeamNames()
      return {
        status: 'lobby',
        timers: DEFAULT_TIMERS,
        targetScore: DEFAULT_TARGET_SCORE,
        requiredClientVersion: BUILD_INFO.version,
        teamNames: { a: names.a, b: names.b },
        scores: { a: 0, b: 0 },
        players: {
          [uid]: {
            name: trimmedName,
            isHost: true,
            team: null,
            connected: true,
            lastSeen: Date.now(),
            clientVersion: BUILD_INFO.version,
          },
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
    await update(playerRef(trimmedCode, uid), {
      name: trimmedName,
      connected: true,
      lastSeen: Date.now(),
      clientVersion: BUILD_INFO.version,
    })
    registerPlayerPresence(trimmedCode, uid)
    return trimmedCode
  }

  await set(playerRef(trimmedCode, uid), {
    name: trimmedName,
    isHost: false,
    team: null,
    connected: true,
    lastSeen: Date.now(),
    clientVersion: BUILD_INFO.version,
  })

  registerPlayerPresence(trimmedCode, uid)
  return trimmedCode
}

export async function setPlayerTeam(code, uid, team) {
  const nextTeam = team ?? null
  const snap = await get(playerRef(code, uid))
  if (!snap.exists()) return
  if (snap.val().team === nextTeam) return

  await update(playerRef(code, uid), { team: nextTeam })

  const roomSnap = await get(roomRef(code))
  if (!roomSnap.exists()) return

  const room = roomSnap.val()
  const round = room.round
  if (room.status !== 'playing' || !round || round.phase !== 'guessing' || round.guess != null) {
    return
  }

  const player = room.players?.[uid]
  if (!player) return

  if (nextTeam !== round.activeTeam || uid === round.captainId) {
    if (round.dials?.[uid] != null) {
      await remove(dialRef(code, uid))
    }
    return
  }

  if (round.dials?.[uid] == null) {
    await set(dialRef(code, uid), 50)
  }
}

export async function setLobbySettings(code, { timers, targetScore }) {
  const updates = {}
  if (timers != null) updates.timers = normalizeTimers(timers)
  if (targetScore != null) updates.targetScore = normalizeTargetScore(targetScore)
  if (Object.keys(updates).length === 0) return
  await update(roomRef(code), updates)
}

/** @deprecated use setLobbySettings */
export async function setRoomTimers(code, timers) {
  await setLobbySettings(code, { timers })
}

export async function startGame(code) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) {
    throw new Error('الغرفة غير موجودة')
  }

  const room = snap.val()
  if (room.status !== 'lobby') {
    throw new Error('اللعبة بدأت بالفعل')
  }

  const players = playersFromRoom(room)
  const teamA = players.filter((p) => p.team === 'a')
  const teamB = players.filter((p) => p.team === 'b')
  if (teamA.length === 0 || teamB.length === 0) {
    throw new Error('يحتاج كل فريق لاعباً واحداً على الأقل')
  }

  const updates = {}
  if (!hasTeamNames(room)) {
    Object.assign(updates, teamNamesUpdate(randomTeamNames()))
  }

  const timers = normalizeTimers(room.timers)
  const { round, usedSpectrums } = buildRoundSetup(players, 'a', {}, timers, null)

  await update(roomRef(code), {
    ...updates,
    status: 'playing',
    requiredClientVersion: BUILD_INFO.version,
    scores: { a: 0, b: 0 },
    usedSpectrums,
    lastCaptain: { a: round.captainId, b: null },
    winner: null,
    round,
  })
}

/** Host-only: clue phase → guessing (reads latest players/teams from server). */
export async function beginGuessing(code) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) return

  const room = snap.val()
  const round = room.round
  if (!round || round.phase !== 'clue') return

  const t = normalizeTimers(room.timers)
  const players = playersFromRoom(room)
  const { captainId, activeTeam } = round
  const eligible = eligibleGuessers(players, activeTeam, captainId)
  const { left, right } = getRoundSpectrum(round)

  await update(roundRef(code), {
    phase: 'guessing',
    left,
    right,
    ...phaseTimerFields(t.guessSec),
    clueFinished: null,
    guesserId: null,
    dials: initialDials(eligible),
    guess: null,
    submitRequested: null,
    bet: null,
    betLocked: null,
    betLockedAt: null,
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
  const snap = await get(roomRef(code))
  if (!snap.exists()) throw new Error('لا يمكن تغيير الكلمات الآن')

  const data = snap.val()
  const round = data.round
  if (
    !round ||
    round.phase !== 'clue' ||
    round.captainId !== uid ||
    round.spectrumSwapped ||
    round.clue?.trim() ||
    round.spectrumIndex == null
  ) {
    throw new Error('لا يمكن تغيير الكلمات الآن')
  }

  const { index, spectrum, usedSpectrums } = pickAlternativeSpectrum(
    data.usedSpectrums || {},
    round.spectrumIndex,
  )

  await update(roomRef(code), {
    'round/left': spectrum.left,
    'round/right': spectrum.right,
    'round/spectrumIndex': index,
    'round/targetCenter': Math.floor(Math.random() * 101),
    'round/spectrumSwapped': true,
    usedSpectrums,
  })
}

/** Host-only: clue timer expired with no hint — 0 points, skip betting → reveal. */
export async function finalizeClueOnTimeout(code) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) return

  const room = snap.val()
  const round = room.round
  if (!round || round.phase !== 'clue' || round.clue?.trim()) return

  await update(roomRef(code), {
    'round/phase': 'reveal',
    'round/guess': 50,
    'round/lastPoints': 0,
    'round/bandPoints': 0,
    'round/betPoints': 0,
    'round/betCorrect': false,
    'round/phaseReadyAt': null,
    'round/phaseEndsAt': null,
    'round/nextRequested': null,
    'round/clueFinished': null,
    'round/guesserId': null,
    'round/dials': null,
    'round/bet': null,
    'round/betLocked': null,
    'round/betLockedAt': null,
    'round/submitRequested': null,
  })
}

/** Eligible guesser writes their own dial position. */
export async function setDial(code, uid, value) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)))
  const snap = await get(roomRef(code))
  if (!snap.exists()) return
  const room = snap.val()
  if (!isEligibleGuesser(room, uid)) return
  if (room.round?.guess != null) return
  await set(dialRef(code, uid), clamped)
}

function submitRequestedRef(code) {
  return ref(db, `game/${code}/round/submitRequested`)
}

/**
 * First submit wins — locks guess and moves to betting.
 *
 * Claims a tiny leaf node first (so dial writes don't starve a whole-room
 * transaction), then the winner performs a single plain update on the round.
 */
export async function submitGuess(code, uid) {
  const pendingRef = submitRequestedRef(code)

  const claim = await runTransaction(pendingRef, (current) => {
    if (current) return undefined
    return uid
  })

  if (!claim.committed) {
    throw new Error('سبق أحد بالتأكيد أو انتهت مرحلة التخمين')
  }

  const snap = await get(roomRef(code))
  const room = snap.exists() ? snap.val() : null
  const round = room?.round

  if (!round || round.phase !== 'guessing' || round.guess != null) {
    await remove(pendingRef).catch(() => {})
    return
  }

  const player = room.players?.[uid]
  if (!player || player.team !== round.activeTeam || uid === round.captainId) {
    await remove(pendingRef).catch(() => {})
    throw new Error('لا يمكنك التخمين الآن')
  }

  const dial = round.dials?.[uid] ?? 50
  const points = scoreBand(dial, round.targetCenter)
  const t = normalizeTimers(room.timers)

  await update(roundRef(code), {
    guesserId: uid,
    guess: dial,
    lastPoints: points,
    phase: 'betting',
    ...phaseTimerFields(t.guessSec),
    submitRequested: null,
    bet: null,
    betLocked: null,
    betLockedAt: null,
  })
}

/** Host-only: guess timer expired with no submit — uses lone remaining dial if only one. */
export async function finalizeGuessOnTimeout(code) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) return

  const room = snap.val()
  const round = room.round
  if (!round || round.phase !== 'guessing' || round.guess != null) return

  const t = normalizeTimers(room.timers)
  const players = playersFromRoom(room)
  const eligible = eligibleGuessers(players, round.activeTeam, round.captainId)
  const activeDials = eligible
    .map((p) => ({ id: p.id, value: round.dials?.[p.id] }))
    .filter((d) => d.value != null)

  let guess = 50
  let guesserId = null
  let lastPoints = 0

  if (activeDials.length === 1) {
    guess = activeDials[0].value
    guesserId = activeDials[0].id
    lastPoints = scoreBand(guess, round.targetCenter)
  }

  await update(roundRef(code), {
    guess,
    guesserId,
    lastPoints,
    phase: 'betting',
    ...phaseTimerFields(t.guessSec),
    submitRequested: null,
    bet: null,
    betLocked: null,
    betLockedAt: null,
  })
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

  await update(roundRef(code), { betLocked: true, betLockedAt: Date.now() })
}

/** Short window so everyone sees the chosen direction light up before reveal. */
export const BET_REVEAL_DELAY_MS = 1000

export function bettingShouldReveal(round) {
  if (!round || round.phase !== 'betting') return false
  const now = Date.now()
  if (round.phaseEndsAt != null && now >= round.phaseEndsAt) return true
  if (round.betLocked) {
    return now >= (round.betLockedAt ?? 0) + BET_REVEAL_DELAY_MS
  }
  return false
}

/**
 * Betting → reveal. Host-only (driven by useBettingAdvance with a re-entry
 * guard). Uses a targeted multi-path update so it always commits and never
 * conflicts with concurrent presence/dial writes under the room.
 */
export async function tryBeginReveal(code) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) return false

  const data = snap.val()
  const round = data.round
  if (!round || !bettingShouldReveal(round)) return false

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
  const nextScores = { a: scores.a ?? 0, b: scores.b ?? 0 }
  nextScores[activeTeam] += bandPoints
  nextScores[opposing] += betPoints

  await update(roomRef(code), {
    'round/phase': 'reveal',
    'round/bandPoints': bandPoints,
    'round/betPoints': betPoints,
    'round/betCorrect': betCorrect,
    'round/phaseReadyAt': null,
    'round/phaseEndsAt': null,
    'round/nextRequested': null,
    'scores/a': nextScores.a,
    'scores/b': nextScores.b,
  })
  return true
}

/**
 * Reveal → next round or game over. Host-only (driven by useRevealAdvance with
 * a re-entry guard). Replaces only the `round` subtree (plus usedSpectrums /
 * lastCaptain) so it never clobbers concurrent presence writes.
 */
export async function tryStartNextRound(code) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) return false

  const data = snap.val()
  const round = data.round
  if (!round || round.phase !== 'reveal' || !round.nextRequested) return false

  const scores = { a: data.scores?.a ?? 0, b: data.scores?.b ?? 0 }
  const winner = getWinner(scores, data.targetScore)
  if (winner) {
    await update(roomRef(code), {
      status: 'finished',
      winner,
      round: null,
    })
    return true
  }

  const players = Object.entries(data.players ?? {}).map(([id, p]) => ({ id, ...p }))
  let nextTeam = opposingTeam(round.activeTeam)
  if (teamPlayersSorted(players, nextTeam).length === 0) {
    nextTeam = round.activeTeam
  }
  if (teamPlayersSorted(players, nextTeam).length === 0) {
    return false
  }

  const usedSpectrums = data.usedSpectrums || {}
  const prevCaptain = data.lastCaptain?.[nextTeam] ?? null
  const { round: nextRound, usedSpectrums: nextUsed } = buildRoundSetup(
    players,
    nextTeam,
    usedSpectrums,
    data.timers,
    prevCaptain,
    round.roundSeq ?? 0,
  )

  await update(roomRef(code), {
    round: nextRound,
    usedSpectrums: nextUsed,
    [`lastCaptain/${nextTeam}`]: nextRound.captainId,
  })
  return true
}

/** Host-only: reset game back to lobby. */
export async function resetToLobby(code, uid, room) {
  const host = room.players?.[uid]
  if (!host?.isHost) {
    throw new Error('المضيف فقط')
  }

  const names = randomTeamNames()
  const updates = {
    status: 'lobby',
    requiredClientVersion: BUILD_INFO.version,
    ...teamNamesUpdate(names),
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

function nextRequestedRef(code) {
  return ref(db, `game/${code}/round/nextRequested`)
}

/** Any player taps continue after reveal; the host client advances the round. */
export async function requestNextRound(code) {
  await set(nextRequestedRef(code), true)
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
  const pref = playerRef(code, uid)
  update(pref, { connected: true, lastSeen: Date.now(), clientVersion: BUILD_INFO.version })
  onDisconnect(pref).update({ connected: false, lastSeen: Date.now() })
}

export function touchPlayerPresence(code, uid) {
  update(playerRef(code, uid), {
    connected: true,
    lastSeen: Date.now(),
    clientVersion: BUILD_INFO.version,
  })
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
      ...phaseTimerFields(t.guessSec),
      submitRequested: null,
      bet: null,
      betLocked: null,
      betLockedAt: null,
    },
  }
}

/** Fix missing host/captain and ghost dials after player leaves. */
export async function reconcileRoom(code) {
  await runTransaction(roomRef(code), (data) => {
    if (!data?.players) return undefined

    const now = Date.now()
    let next = { ...data, players: { ...data.players } }
    let playerIds = Object.keys(next.players)
    if (playerIds.length === 0) return undefined

    for (const id of [...playerIds]) {
      const p = next.players[id]
      if (p.connected === false && p.lastSeen != null && now - p.lastSeen > PRESENCE_GRACE_MS) {
        delete next.players[id]
      }
    }
    playerIds = Object.keys(next.players)
    if (playerIds.length === 0) return undefined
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

export function getTeamNames(room) {
  return room?.teamNames ?? null
}

export function teamDisplay(team, room) {
  const name = room?.teamNames?.[team]
  if (name) return name
  if (team === 'a') return 'الفريق أ'
  if (team === 'b') return 'الفريق ب'
  return team ?? '—'
}

export function getRoomTimers(room) {
  return normalizeTimers(room?.timers)
}

export function getScores(room) {
  return { a: room?.scores?.a ?? 0, b: room?.scores?.b ?? 0 }
}

export function getTargetScore(room) {
  return normalizeTargetScore(room?.targetScore)
}
