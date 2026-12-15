import { get, onDisconnect, onValue, ref, runTransaction, serverTimestamp, update } from 'firebase/database'
import { db } from '../firebase'
import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from './roomCode'
import {
  getWinner,
  normalizeTargetScore,
  DEFAULT_TARGET_SCORE,
} from './scoring'
import { DEFAULT_TIMERS, normalizeTimers, phaseTimerFields, ROUND_END_BUFFER_MS, skipDeadline } from './timers'
import { getTeamNames, randomTeamNames, validPair } from './teamNames'
import {
  canJoinGuessing,
  isLightningRound,
  lightningBothTeamsLocked,
  lightningCaptainTeam,
  lightningCluesReady,
  lightningEligibleGuessers,
  isRoundGuesser,
  lightningTeamLocked,
  lightningTeamScores,
} from '../lightningRound'
import { averageDialValues } from './guessAverage'
import { clampSpectrumValue, dialValue } from './spectrumValue'
import { computeRevealStatDeltas } from './playerStats'
import { SPECTRUMS } from '../words'
import { BUILD_INFO } from '../buildInfo'

export {
  isLightningCaptain,
  isLightningRound,
  lightningCaptainTeam,
  lightningEligibleGuessers,
  isRoundGuesser,
  lightningTeamLocked,
} from '../lightningRound'

/** Keep players in room after brief mobile background disconnects. */
export const PRESENCE_GRACE_MS = 3 * 60 * 1000

// Only a host can replace a retired pair. A rematch or a second host tab may
// have already picked a valid pair by the time the transaction runs.
export async function ensureTeamNames(code, uid) {
  const names = randomTeamNames()
  await runTransaction(roomRef(code), room => {
    if (!room?.players?.[uid]?.isHost || validPair(room.teamNames)) return
    return { ...room, teamNames: names }
  })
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

// Timed actions must never be queued against a disconnected client's cache.
let connected = false
onValue(ref(db, '.info/connected'), snapshot => { connected = snapshot.val() === true })

function acceptsInput(round, phase, roundId) {
  return connected && !!roundId && isLightningRound(round) && round.id === roundId &&
    round.phase === phase && (round.phaseEndsAt == null || Date.now() < round.phaseEndsAt)
}

// Store the identity with the value so a conditional write can be scoped to one
// player's pin without contending with every other drag on the room.
function freshDial(round) {
  return { roundId: round.id, value: 50 }
}

function initialDials(eligible, round) {
  return Object.fromEntries(eligible.map(p => [p.id, freshDial(round)]))
}

function isEligibleGuesser(room, uid) {
  const round = room?.round
  const player = room?.players?.[uid]
  if (!round || !player || round.phase !== 'guessing') return false

  if (!isLightningRound(round) || !['a', 'b'].includes(player.team)) return false
  return isRoundGuesser(round, uid, player.team) &&
    !lightningTeamLocked(round, player.team) &&
    round.teamGuessSubmissions?.[player.team]?.[uid] == null
}

function lightningTeamEligibleGuessers(players, round, team) {
  return lightningEligibleGuessers(players, round).filter(p => p.team === team)
}

function resolveGuessFromSubmissions(eligible, submissions) {
  const entries = eligible
    .filter((p) => submissions?.[p.id] != null)
    .map((p) => ({ id: p.id, value: submissions[p.id] }))
  const { value, count } = averageDialValues(entries.map((e) => e.value))
  return {
    value: count ? value : null,
    guesserId: count === 1 ? entries[0].id : null,
    averageUsed: count >= 2,
  }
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

function pickSpectrum(usedSpectrums = {}, previous) {
  let pool = usedSpectrums ?? {}
  const candidates = SPECTRUMS.map((_, index) => index).filter(index => {
    const pair = SPECTRUMS[index]
    return !previous || pair.left !== previous.left || pair.right !== previous.right
  })
  let available = candidates.filter(index => !pool[index])
  if (available.length === 0) {
    pool = {}
    available = candidates
  }
  const pick = available[Math.floor(Math.random() * available.length)]
  const spectrum = SPECTRUMS[pick]
  return {
    index: pick,
    spectrum,
    usedSpectrums: { ...pool, [pick]: true },
  }
}

function playersFromRoom(room) {
  return Object.entries(room.players ?? {}).map(([id, player]) => ({ id, ...player }))
}

export function nextCaptains(room, lastCaptain = room.round?.captains ?? room.lastCaptain) {
  const players = playersFromRoom(room)
  if (!['a', 'b'].every(team => players.some(p => p.team === team))) return null
  return {
    a: nextCaptainId(players, 'a', lastCaptain?.a),
    b: nextCaptainId(players, 'b', lastCaptain?.b),
  }
}

function battleFields(room, roundSeq, lastCaptain, decider = false) {
  const captains = nextCaptains(room, lastCaptain)
  if (!captains) throw new Error('لا يوجد لاعبون في الفريق')
  return {
    round: {
      id: crypto.randomUUID(),
      roundSeq,
      roundType: 'lightning',
      captains,
      phase: 'captains',
      isDecider: decider,
    },
    lastCaptain: captains,
  }
}

export async function continueFromCaptains(code, uid, roundId) {
  const result = await runTransaction(roomRef(code), room => {
    const round = room?.round
    if (!roundId || room?.status !== 'playing' || round?.phase !== 'captains' || round.id !== roundId) return
    if (!room.players?.[uid]?.isHost) throw new Error('المتابعة للمضيف فقط')
    return dealClues(room, round)
  }, { applyLocally: false })
  return result.committed
}

function dealClues(room, round) {
  const replacing = round.phase === 'clue'
  const { index, spectrum, usedSpectrums } = pickSpectrum(room.usedSpectrums, replacing ? getRoundSpectrum(round) : null)
  return {
    ...room, usedSpectrums,
    round: {
      ...round, phase: 'clue',
      // New identity invalidates old drafts, votes, submissions and delayed timers.
      id: replacing ? crypto.randomUUID() : round.id,
      skipVoter: null,
      left: spectrum.left, right: spectrum.right, spectrumIndex: index,
      targetCenter: replacing ? round.targetCenter : Math.floor(Math.random() * 101),
      clues: { a: '', b: '' },
      clueFinished: { a: false, b: false },
      ...phaseTimerFields(normalizeTimers(room.timers).clueSec),
    },
  }
}

// A single pending vote is enough. The other captain's vote deals the new
// words in the same transaction, so two simultaneous taps cannot skip twice.
export async function voteToSkip(code, uid, roundId) {
  if (!connected) throw new Error('انقطع الاتصال، حاول مجدداً')
  const result = await runTransaction(roomRef(code), room => {
    const round = room?.round
    if (room?.status !== 'playing' || !acceptsInput(round, 'clue', roundId) ||
        lightningCluesReady(round)) return
    const now = Date.now()
    const deadline = skipDeadline(round)
    if (!deadline || now < round.phaseReadyAt || now >= deadline) return
    const side = lightningCaptainTeam(round, uid)
    if (!side || room.players?.[uid]?.team !== side || round.skipVoter === uid) return
    const other = side === 'a' ? 'b' : 'a'
    if (round.skipVoter && round.skipVoter === round.captains[other] &&
        room.players?.[round.skipVoter]?.team === other) {
      return dealClues(room, round)
    }
    return { ...room, round: { ...round, skipVoter: uid } }
  }, { applyLocally: false })
  return result.committed
}

// One host action commits the exact next matchup and starts its buffered timer.
export async function advanceFromReveal(code, uid, roundId) {
  const result = await runTransaction(roomRef(code), room => {
    const round = room?.round
    if (!roundId || room?.status !== 'playing' || round?.phase !== 'reveal' || round.id !== roundId) return
    if (!room.players?.[uid]?.isHost) throw new Error('المتابعة للمضيف فقط')
    const scores = getScores(room)
    const winner = getWinner(scores, room.targetScore)
    if (winner) return { ...room, status: 'finished', winner, round: null }
    const tied = scores.a === scores.b && scores.a >= getTargetScore(room)
    const fields = battleFields(room, (round.roundSeq ?? 0) + 1, round.captains ?? room.lastCaptain, tied)
    return dealClues({ ...room, ...fields }, fields.round)
  }, { applyLocally: false })
  return result.committed
}

// Replace an unfinished round from an older client without touching banked scores.
export async function resumeBattle(code, uid) {
  await runTransaction(roomRef(code), (room) => {
    if (!room || room.status !== 'playing' || !shouldRunHostTimers(room, uid)
      || !room.round || isLightningRound(room.round)) return
    const players = playersFromRoom(room)
    if (!['a', 'b'].every(team => players.some(p => p.team === team))) return
    const seq = (room.round.roundSeq || 1) + (room.round.phase === 'reveal' ? 1 : 0)
    const winner = getWinner(room.scores, room.targetScore)
    if (winner) return { ...room, status: 'finished', winner, round: null }
    return { ...room, ...battleFields(room, seq, room.lastCaptain) }
  })
}

export async function createGame(uid, name) {
  const trimmedName = name.trim()
  if (!trimmedName) {
    throw new Error('أدخل اسمك')
  }

  const names = randomTeamNames()
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = generateRoomCode()
    const result = await runTransaction(roomRef(code), (current) => {
      if (current !== null) {
        return undefined
      }
      return {
        status: 'lobby',
        timers: DEFAULT_TIMERS,
        targetScore: DEFAULT_TARGET_SCORE,
        requiredClientVersion: BUILD_INFO.version,
        teamNames: names,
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

  // Check status and preserve a returning player's role in the same commit.
  const result = await runTransaction(roomRef(trimmedCode), room => {
    // A cold cache supplies null first. A conflicting server value triggers a retry.
    if (!room) return null
    const existing = room.players?.[uid]
    // Validate even a cached finished state against the server in case of a rematch.
    if (room.status === 'finished' && !existing?.team) return room
    const priorTeam = room.round?.guessers?.[uid]?.team ??
      ['a','b'].find(team => room.round?.captains?.[team] === uid)
    room.players ??= {}
    room.players[uid] = {
      ...existing, name: trimmedName, isHost: !!existing?.isHost,
      team: existing?.team ?? priorTeam ?? null,
      connected: true, lastSeen: Date.now(), clientVersion: BUILD_INFO.version,
    }
    return room
  }, { applyLocally: false })
  if (!result.snapshot.exists()) throw new Error('الغرفة غير موجودة')
  if (result.snapshot.child('status').val() === 'finished' && !result.snapshot.child('players/' + uid + '/team').exists()) {
    throw new Error('انتهت اللعبة — انتظر المضيف لبدء لعبة جديدة')
  }
  registerPlayerPresence(trimmedCode, uid)
  return trimmedCode
}

export async function setPlayerTeam(code, uid, team) {
  const nextTeam = team ?? null
  if (![null, 'a', 'b'].includes(nextTeam)) throw new Error('الفريق غير صالح')
  await runTransaction(roomRef(code), room => {
    const player = room?.players?.[uid]
    if (!player || (player.team ?? null) === nextTeam) return
    if (room.status === 'finished') throw new Error('انتهت اللعبة')
    if (room.status === 'playing' && player.team) {
      throw new Error('لا يمكن تغيير الفريق أثناء اللعبة')
    }
    const round = room.round
    if (room.status === 'playing' && canJoinGuessing(round, nextTeam)) {
      // Register the new dial and the team selection together. Preserve existing
      // guesses, the original deadline and the order of existing player colors.
      if (!round.guessers) {
        round.guessers = Object.fromEntries(lightningEligibleGuessers(playersFromRoom(room), round)
          .map(p => [p.id, {team:p.team, name:p.name ?? '—'}]))
      }
      const joinOrder = 1 + Math.max(0, ...Object.values(round.guessers).map(p => p.joinOrder ?? 0))
      round.guessers[uid] = {team:nextTeam, name:player.name ?? '—', joinOrder}
      round.dials ??= {}
      round.dials[uid] = freshDial(round)
      if (round.teamGuesses?.[nextTeam]?.noGuess) delete round.teamGuesses[nextTeam]
    }
    player.team = nextTeam
    return room
  }, { applyLocally: false })
}

function shuffleIds(ids) {
  const list = [...ids]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

/** Host-only: shuffle all players into balanced teams (e.g. 3v2, 4v3 when odd). */
export async function randomizeLobbyTeams(code, hostUid) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) throw new Error('الغرفة غير موجودة')

  const room = snap.val()
  if (room.status !== 'lobby') {
    throw new Error('لا يمكن توزيع الفرق بعد بدء اللعبة')
  }
  if (!room.players?.[hostUid]?.isHost) {
    throw new Error('المضيف فقط')
  }

  const playerIds = Object.keys(room.players ?? {})
  if (playerIds.length < 2) {
    throw new Error('يحتاج لاعبان على الأقل')
  }

  const shuffled = shuffleIds(playerIds)
  const n = shuffled.length
  const larger = Math.ceil(n / 2)
  const smaller = n - larger
  const teamAGetsExtra = n % 2 === 0 ? true : Math.random() < 0.5
  const sizeA = teamAGetsExtra ? larger : smaller

  const updates = {}
  shuffled.forEach((id, index) => {
    updates[`players/${id}/team`] = index < sizeA ? 'a' : 'b'
  })

  await update(roomRef(code), updates)
}

export async function setLobbySettings(code, uid, { timers, targetScore }) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) throw new Error('الغرفة غير موجودة')

  const room = snap.val()
  if (room.status !== 'lobby') {
    throw new Error('لا يمكن تغيير الإعدادات بعد بدء اللعبة')
  }
  if (!room.players?.[uid]?.isHost) {
    throw new Error('المضيف فقط')
  }

  const updates = {}
  if (timers != null) updates.timers = normalizeTimers(timers)
  if (targetScore != null) updates.targetScore = normalizeTargetScore(targetScore)
  if (Object.keys(updates).length === 0) return
  await update(roomRef(code), updates)
}

/** @deprecated use setLobbySettings */
export async function setRoomTimers(code, uid, timers) {
  await setLobbySettings(code, uid, { timers })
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
  if (players.some(p => p.isHost && !p.team)) throw new Error('اختر فريقك قبل بدء اللعبة')
  const teamA = players.filter((p) => p.team === 'a')
  const teamB = players.filter((p) => p.team === 'b')
  if (teamA.length === 0 || teamB.length === 0) {
    throw new Error('يحتاج كل فريق لاعباً واحداً على الأقل')
  }

  const updates = {}
  if (!validPair(room.teamNames)) updates.teamNames = randomTeamNames()

  await update(roomRef(code), {
    ...updates,
    status: 'playing',
    requiredClientVersion: BUILD_INFO.version,
    scores: { a: 0, b: 0 },
    playerStats: {},
    usedSpectrums: null,
    ...battleFields(room, 1, {}),
    winner: null,
  })
}

export async function submitLightningClue(code, uid, clue, roundId) {
  const trimmed = clue.trim().slice(0, 40)
  if (!trimmed) throw new Error('أدخل تلميحاً')
  if (!connected) throw new Error('انقطع الاتصال، حاول مجدداً')
  const expected = roundId ?? (await get(roundRef(code))).val()?.id
  const result = await runTransaction(roundRef(code), round => {
    if (!acceptsInput(round, 'clue', expected)) return
    const team = lightningCaptainTeam(round, uid)
    if (!team || round.clueFinished?.[team]) return
    return {
      ...round,
      clues: { ...round.clues, [team]: trimmed },
      clueFinished: { ...round.clueFinished, [team]: true },
    }
  }, { applyLocally: false })
  if (!result.committed) throw new Error('لا يمكن إرسال التلميح الآن')
}

// A missed clue closes only that team's turn. The other team still guesses.
async function startGuessing(code, expired, roundId) {
  await runTransaction(roomRef(code), room => {
    const round = room?.round
    if (!isLightningRound(round) || round.phase !== 'clue' || (roundId && round.id !== roundId)) return
    if (!expired && !lightningCluesReady(round)) return
    const eligible = lightningEligibleGuessers(playersFromRoom(room), round)
      .filter(player => round.clueFinished?.[player.team])
    const teamGuesses = {}
    for (const team of ['a', 'b']) {
      if (!round.clueFinished?.[team]) teamGuesses[team] = { missedClue: true }
      else if (!eligible.some(p => p.team === team)) teamGuesses[team] = { noGuess: true }
    }
    const guessers = Object.fromEntries(eligible.map(({id, team, name}) => [id, {team, name:name ?? '—'}]))
    const next = { ...round, phase: 'guessing', skipVoter: null, teamGuesses, guessers, dials: initialDials(eligible, round),
      ...phaseTimerFields(normalizeTimers(room.timers).guessSec) }
    if (lightningBothTeamsLocked(next)) return closeRound(room, next)
    return { ...room, round: next }
  })
}

export function beginLightningGuessing(code, roundId) {
  return startGuessing(code, false, roundId)
}

export function finalizeLightningClueOnTimeout(code, roundId) {
  return startGuessing(code, true, roundId)
}

// Freeze submissions for the shared results buffer, including rounds with no clues.
function closeRound(room, round) {
  return { ...room, round: {
    ...round, phase: 'ending', phaseReadyAt: null, phaseEndsAt: Date.now() + ROUND_END_BUFFER_MS,
  } }
}

export async function revealAfterBuffer(code) {
  await runTransaction(roomRef(code), room => {
    const round = room?.round
    if (round?.phase !== 'ending' || Date.now() < round.phaseEndsAt) return
    return revealRoom(room, round)
  })
}

function revealRoom(room, round) {
  const points = lightningTeamScores(
    round.teamGuesses.a.value, round.teamGuesses.b.value, round.targetCenter,
  )
  const scores = getScores(room)
  for (const team of ['a', 'b']) scores[team] += points[team]
  const result = { ...round, phase: 'reveal', lightningPoints: points,
    phaseReadyAt: null, phaseEndsAt: null }
  const playerStats = { ...room.playerStats }
  for (const [id, delta] of Object.entries(computeRevealStatDeltas(result))) {
    const prev = playerStats[id]
    playerStats[id] = {
      markerPoints: (prev?.markerPoints ?? 0) + delta.markerPoints,
      hintPoints: (prev?.hintPoints ?? 0) + delta.hintPoints,
    }
  }
  return { ...room, scores, round: result, playerStats }
}

// Freeze the final guesses before the reveal buffer starts.
async function finishGuessing(code, expired, roundId) {
  await runTransaction(roomRef(code), room => {
    const round = room?.round
    if (!isLightningRound(round) || round.phase !== 'guessing' || (roundId && round.id !== roundId)) return
    if (!expired && !lightningBothTeamsLocked(round)) return
    const teamGuesses = { ...round.teamGuesses }
    for (const team of ['a', 'b']) {
      if (teamGuesses[team]) continue
      const eligible = lightningTeamEligibleGuessers(playersFromRoom(room), round, team)
      const resolved = resolveGuessFromSubmissions(eligible, round.teamGuessSubmissions?.[team])
      teamGuesses[team] = resolved.value == null ? { noGuess: true } : resolved
    }
    return closeRound(room, { ...round, teamGuesses })
  })
}

export function beginLightningReveal(code, roundId) {
  return finishGuessing(code, false, roundId)
}

export function finalizeLightningGuessOnTimeout(code, roundId) {
  return finishGuessing(code, true, roundId)
}

/** Lightning: per-team guess — averaged when 2+ guessers on a team confirm. */
export async function submitLightningGuess(code, uid, roundId, finalValue) {
  if (!connected) throw new Error('انقطع الاتصال، حاول مجدداً')
  const snap = await get(roomRef(code))
  if (!snap.exists()) throw new Error('لا يمكنك التخمين الآن')

  const room = snap.val()
  const round = room.round
  const player = room.players?.[uid]

  if (!acceptsInput(round, 'guessing', roundId ?? round?.id)) {
    throw new Error('لا يمكنك التخمين الآن')
  }
  if (!player?.team || (player.team !== 'a' && player.team !== 'b')) {
    throw new Error('لا يمكنك التخمين الآن')
  }
  if (uid === round.captains?.[player.team]) {
    throw new Error('القائد لا يخمّن')
  }
  if (!isRoundGuesser(round, uid, player.team)) throw new Error('ستشارك في الجولة التالية')
  if (lightningTeamLocked(round, player.team)) {
    throw new Error('انتهى تخمين فريقك')
  }

  const team = player.team
  const teamSubs = round.teamGuessSubmissions?.[team] ?? {}
  if (teamSubs[uid] != null) {
    throw new Error('سبق تأكيد تخمينك')
  }

  // Commit the last submission and the team lock together, even on simultaneous taps.
  const result = await runTransaction(roundRef(code), current => {
    if (!acceptsInput(current, 'guessing', round.id) || !isRoundGuesser(current, uid, team) ||
        lightningTeamLocked(current, team) || current.teamGuessSubmissions?.[team]?.[uid] != null) return
    // On a transaction retry a new teammate may have joined since the initial read.
    const roster = current.guessers
      ? Object.entries(current.guessers).filter(([id]) => current.dials?.[id] != null)
        .map(([id,p]) => ({...p,id}))
      : playersFromRoom(room)
    const eligible = lightningTeamEligibleGuessers(roster, current, team)
    const value = finalValue == null ? dialValue(current, uid) : clampSpectrumValue(finalValue)
    const subs = { ...current.teamGuessSubmissions?.[team], [uid]: value }
    current.teamGuessSubmissions = { ...current.teamGuessSubmissions, [team]: subs }
    if (eligible.every(p => subs[p.id] != null)) {
      const resolved = resolveGuessFromSubmissions(eligible, subs)
      current.teamGuesses = { ...current.teamGuesses, [team]: resolved }
    }
    return current
  }, { applyLocally: false })
  if (!result.committed) throw new Error('لا يمكنك التخمين الآن')
}

/** The caller supplies the room it rendered, before any asynchronous work. */
export async function setDial(code, uid, value, renderedRoom) {
  if (!connected) return false
  const room = renderedRoom ?? (await get(roomRef(code))).val()
  const round = room?.round
  if (!acceptsInput(round, 'guessing', round?.id) || !isEligibleGuesser(room, uid)) return false
  const clamped = clampSpectrumValue(value)
  if (typeof round.dials?.[uid] === 'number') {
    // A room already in progress on the previous build uses numeric dials.
    const result = await runTransaction(roundRef(code), current => {
      if (!acceptsInput(current, 'guessing', round.id) ||
          !isEligibleGuesser({ ...room, round: current }, uid)) return
      return { ...current, dials: { ...current.dials, [uid]: clamped } }
    })
    return result.committed
  }
  const result = await runTransaction(dialRef(code, uid), dial => {
    if (dial?.roundId !== round.id || !acceptsInput(round, 'guessing', round.id)) return
    return { roundId: round.id, value: clamped }
  })
  return result.committed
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
    teamNames: names,
    scores: { a: 0, b: 0 },
    usedSpectrums: null,
    lastCaptain: null,
    winner: null,
    round: null,
    playerStats: null,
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

/** Lowest-uid player runs timers when the host is disconnected. */
export function shouldRunHostTimers(room, uid) {
  if (!room?.players?.[uid]) return false
  const ids = Object.keys(room.players).filter(id => room.players[id].team && room.players[id].connected !== false).sort()
  const hostId = ids.find((id) => room.players[id].isHost)
  if (hostId && room.players[hostId]) {
    return hostId === uid
  }
  return ids[0] === uid
}

export function registerPlayerPresence(code, uid) {
  const pref = playerRef(code, uid)
  update(pref, { connected: true, lastSeen: Date.now(), clientVersion: BUILD_INFO.version })
  onDisconnect(pref).update({ connected: false, lastSeen: serverTimestamp() })
}

export function touchPlayerPresence(code, uid) {
  update(playerRef(code, uid), {
    connected: true,
    lastSeen: Date.now(),
    clientVersion: BUILD_INFO.version,
  })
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
    let changed = playerIds.length !== Object.keys(data.players).length

    const hostId = playerIds.find((id) => next.players[id].isHost)
    if (!hostId || !next.players[hostId]) {
      const ordered = [...playerIds].sort()
      const newHost = ordered.find(id => next.players[id].team && next.players[id].connected !== false)
        ?? ordered.find(id => next.players[id].connected !== false) ?? ordered[0]
      for (const id of playerIds) {
        next.players[id] = { ...next.players[id], isHost: id === newHost }
      }
      changed = true
    }

    if (!round) return changed ? next : undefined

    const players = playersFromRoom({ players: next.players })

    if (!isLightningRound(round)) return changed ? next : undefined
    if (round.phase === 'captains' || round.phase === 'clue') {
      for (const team of ['a', 'b']) {
        if (next.players[round.captains?.[team]]?.team === team || round.clueFinished?.[team]) continue
        if (!players.some(p => p.team === team)) continue
        const captain = nextCaptainId(players, team, next.lastCaptain?.[team])
        if (round.skipVoter === round.captains?.[team]) delete round.skipVoter
        round.captains = { ...round.captains, [team]: captain }
        next.lastCaptain = { ...next.lastCaptain, [team]: captain }
        changed = true
      }
    }
    if (round.phase === 'guessing') {
      const eligible = lightningEligibleGuessers(players, round)
      const dials = Object.fromEntries(eligible.map(p => [p.id, round.dials?.[p.id] ?? freshDial(round)]))
      for (const team of ['a','b']) {
        if (lightningTeamLocked(round, team)) continue
        const teamPlayers = eligible.filter(p => p.team === team)
        const subs = round.teamGuessSubmissions?.[team]
        if (!teamPlayers.every(p => subs?.[p.id] != null)) continue
        round.teamGuesses = { ...round.teamGuesses, [team]: teamPlayers.length
          ? resolveGuessFromSubmissions(teamPlayers, subs) : { noGuess:true } }
        changed = true
      }
      if (Object.keys(dials).length !== Object.keys(round.dials ?? {}).length ||
          eligible.some(p => round.dials?.[p.id] == null)) {
        round.dials = dials
        changed = true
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

export function teamDisplay(team, room) {
  const name = getTeamNames(room)[team]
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
