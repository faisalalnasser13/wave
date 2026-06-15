import { get, onDisconnect, onValue, ref, remove, runTransaction, set, update } from 'firebase/database'
import { db } from '../firebase'
import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from './roomCode'
import {
  bothCrossedTargetSimultaneously,
  scoreBand,
  isBetCorrect,
  SCORING,
  getWinner,
  normalizeTargetScore,
  DEFAULT_TARGET_SCORE,
} from './scoring'
import { DEFAULT_TIMERS, normalizeTimers, phaseTimerFields } from './timers'
import { randomTeamNames } from './teamNames'
import {
  getCategorySpectrum,
  isCategoryRound,
  pickCategory,
  pickCategorySpectrum,
  pickAlternativeCategorySpectrum,
} from '../categoryRounds'
import {
  isLightningRound,
  lightningBothTeamsLocked,
  lightningCaptainTeam,
  lightningCluesReady,
  lightningEligibleGuessers,
  lightningTeamLocked,
  lightningTeamScores,
  LIGHTNING_CLUE_TIMEOUT_POINTS,
} from '../lightningRound'
import { averageDialValues, usesAverageGuessing } from './guessAverage'
import {
  isRegularRound,
  nextActiveTeamAfterScheduling,
  pendingRegularTeamAfterRound,
  rollNextRoundType,
} from './roundSchedule'
import { clampSpectrumValue } from './spectrumValue'
import { collectRevealStatsUpdate } from './playerStats'
import { SPECTRUMS } from '../words'
import { BUILD_INFO } from '../buildInfo'

export { getCategoryLabel, isCategoryRound } from '../categoryRounds'
export {
  isLightningCaptain,
  isLightningRound,
  lightningCaptainTeam,
  lightningEligibleGuessers,
  lightningTeamLocked,
} from '../lightningRound'
export { getCategoryTheme, getRoundTheme } from '../categoryThemes'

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

  if (isLightningRound(round)) {
    if (player.team !== 'a' && player.team !== 'b') return false
    if (uid === round.captains?.[player.team]) return false
    if (lightningTeamLocked(round, player.team)) return false
    if (round.teamGuessSubmissions?.[player.team]?.[uid] != null) return false
    return true
  }

  if (player.team !== round.activeTeam || uid === round.captainId) return false
  if (round.guessSubmissions?.[uid] != null) return false
  return true
}

function lightningTeamEligibleGuessers(players, round, team) {
  return players.filter((p) => p.team === team && p.id !== round.captains?.[team])
}

function resolveGuessFromSubmissions(eligible, submissions) {
  const entries = eligible
    .filter((p) => submissions?.[p.id] != null)
    .map((p) => ({ id: p.id, value: submissions[p.id] }))
  const { value, count } = averageDialValues(entries.map((e) => e.value))
  return {
    value,
    guesserId: count === 1 ? entries[0].id : null,
    averageUsed: count >= 2,
  }
}

function resolveActiveTeamGuess(room, round) {
  const players = playersFromRoom(room)
  const eligible = eligibleGuessers(players, round.activeTeam, round.captainId)

  if (!usesAverageGuessing(eligible.length)) {
    const subs = round.guessSubmissions ?? {}
    const submitted = eligible.filter((p) => subs[p.id] != null)
    if (submitted.length === 1) {
      const guess = subs[submitted[0].id]
      return {
        guess,
        guesserId: submitted[0].id,
        guessAverageUsed: false,
        lastPoints: scoreBand(guess, round.targetCenter),
      }
    }

    const activeDials = eligible
      .map((p) => ({ id: p.id, value: round.dials?.[p.id] }))
      .filter((d) => d.value != null)
    if (activeDials.length === 1) {
      const guess = activeDials[0].value
      return {
        guess,
        guesserId: activeDials[0].id,
        guessAverageUsed: false,
        lastPoints: scoreBand(guess, round.targetCenter),
      }
    }
    return { guess: 50, guesserId: null, guessAverageUsed: false, lastPoints: 0 }
  }

  const resolved = resolveGuessFromSubmissions(eligible, round.guessSubmissions ?? {})
  return {
    guess: resolved.value,
    guesserId: resolved.guesserId,
    guessAverageUsed: resolved.averageUsed,
    lastPoints: scoreBand(resolved.value, round.targetCenter),
  }
}

/** Guessing timer expired with no تأكيد — skip betting, 0 points, reveal. */
async function advanceToGuessTimeoutReveal(code, room, round) {
  const updates = {
    'round/phase': 'reveal',
    'round/guess': null,
    'round/guesserId': null,
    'round/guessTimedOut': true,
    'round/guessAverageUsed': false,
    'round/lastPoints': 0,
    'round/bandPoints': 0,
    'round/betPoints': 0,
    'round/betCorrect': false,
    'round/phaseReadyAt': null,
    'round/phaseEndsAt': null,
    'round/nextRequested': null,
    'round/bet': null,
    'round/betLocked': null,
    'round/betLockedAt': null,
    'round/submitRequested': null,
    ...collectRevealStatsUpdate(room, { ...round, bandPoints: 0 }),
  }
  await update(roomRef(code), updates)
}

function eligibleGuessSubmissions(round, eligible) {
  const subs = round.guessSubmissions ?? {}
  return eligible.filter((p) => subs[p.id] != null)
}

function resolveConfirmedTeamGuess(room, round) {
  const players = playersFromRoom(room)
  const eligible = eligibleGuessers(players, round.activeTeam, round.captainId)
  const resolved = resolveGuessFromSubmissions(eligible, round.guessSubmissions ?? {})
  return {
    guess: resolved.value,
    guesserId: resolved.guesserId,
    guessAverageUsed: resolved.averageUsed,
    lastPoints: scoreBand(resolved.value, round.targetCenter),
  }
}

async function advanceActiveTeamToBetting(code, room, resolved) {
  const t = normalizeTimers(room.timers)
  const updates = {
    guess: resolved.guess,
    guesserId: resolved.guesserId,
    guessAverageUsed: resolved.guessAverageUsed,
    lastPoints: resolved.lastPoints,
    phase: 'betting',
    ...phaseTimerFields(t.guessSec),
    submitRequested: null,
    bet: null,
    betLocked: null,
    betLockedAt: null,
  }

  if (resolved.guesserId && !resolved.guessAverageUsed && resolved.guess != null) {
    updates[`guessSubmissions/${resolved.guesserId}`] = resolved.guess
  }

  await update(roundRef(code), updates)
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

/** After a duel, persist both captains so rotation continues into the next round. */
function lastCaptainStateAfterRound(finishedRound, roomLastCaptain) {
  const lastCaptain = { ...(roomLastCaptain ?? {}) }
  if (isLightningRound(finishedRound) && finishedRound.captains) {
    lastCaptain.a = finishedRound.captains.a
    lastCaptain.b = finishedRound.captains.b
  }
  return lastCaptain
}

function lastCaptainUpdatesForNewRound(setupRound) {
  if (isRegularRound(setupRound)) {
    return { [`lastCaptain/${setupRound.activeTeam}`]: setupRound.captainId }
  }
  if (isLightningRound(setupRound) && setupRound.captains) {
    return {
      'lastCaptain/a': setupRound.captains.a,
      'lastCaptain/b': setupRound.captains.b,
    }
  }
  return {}
}

/** Canonical word pair for a round — derive from category or global pool via spectrumIndex. */
export function getRoundSpectrum(round) {
  if (isCategoryRound(round)) {
    const category = getCategorySpectrum(round)
    if (category) return category
  }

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

function baseRoundFields(players, activeTeam, timers, lastCaptain, roundSeq) {
  const t = normalizeTimers(timers)
  const prevCaptain = lastCaptain?.[activeTeam] ?? null
  return {
    roundSeq,
    activeTeam,
    captainId: nextCaptainId(players, activeTeam, prevCaptain),
    phase: 'clue',
    spectrumSwapped: false,
    targetCenter: Math.floor(Math.random() * 101),
    clue: '',
    clueFinished: null,
    guesserId: null,
    dials: null,
    guess: null,
    guessSubmissions: null,
    guessAverageUsed: null,
    submitRequested: null,
    bet: null,
    betLocked: null,
    betLockedAt: null,
    nextRequested: null,
    ...phaseTimerFields(t.clueSec),
  }
}

function buildLightningRoundSetup(players, pools, timers, lastCaptain, roundSeq) {
  const t = normalizeTimers(timers)
  const usedSpectrums = pools?.usedSpectrums ?? {}
  const { index, spectrum, usedSpectrums: nextUsed } = pickSpectrum(usedSpectrums)
  const captains = {
    a: nextCaptainId(players, 'a', lastCaptain?.a ?? null),
    b: nextCaptainId(players, 'b', lastCaptain?.b ?? null),
  }

  return {
    round: {
      roundSeq,
      roundType: 'lightning',
      activeTeam: 'a',
      captainId: captains.a,
      categoryId: null,
      captains,
      phase: 'clue',
      left: spectrum.left,
      right: spectrum.right,
      spectrumIndex: index,
      spectrumSwapped: false,
      targetCenter: Math.floor(Math.random() * 101),
      clues: { a: '', b: '' },
      clueFinished: { a: false, b: false },
      clue: '',
      teamGuesses: { a: null, b: null },
      teamGuessSubmissions: null,
      guesserId: null,
      dials: null,
      guess: null,
      guessSubmissions: null,
      guessAverageUsed: null,
      submitRequested: { a: null, b: null },
      bet: null,
      betLocked: null,
      betLockedAt: null,
      nextRequested: null,
      ...phaseTimerFields(t.clueSec),
    },
    usedSpectrums: nextUsed,
    usedCategories: pools?.usedCategories ?? {},
    usedCategorySpectrums: pools?.usedCategorySpectrums ?? {},
  }
}

function buildNormalRoundSetup(players, activeTeam, usedSpectrums, timers, lastCaptain, roundSeq) {
  const { index, spectrum, usedSpectrums: nextUsed } = pickSpectrum(usedSpectrums)
  return {
    round: {
      ...baseRoundFields(players, activeTeam, timers, lastCaptain, roundSeq),
      roundType: 'normal',
      categoryId: null,
      left: spectrum.left,
      right: spectrum.right,
      spectrumIndex: index,
    },
    usedSpectrums: nextUsed,
    usedCategories: {},
    usedCategorySpectrums: {},
  }
}

function buildCategoryRoundSetup(
  players,
  activeTeam,
  usedSpectrums,
  usedCategories,
  usedCategorySpectrums,
  timers,
  lastCaptain,
  roundSeq,
) {
  const { categoryId, usedCategories: nextUsedCategories } = pickCategory(usedCategories)
  const categoryUsed = usedCategorySpectrums[categoryId] ?? {}
  const { index, spectrum, usedForCategory } = pickCategorySpectrum(categoryId, categoryUsed)

  return {
    round: {
      ...baseRoundFields(players, activeTeam, timers, lastCaptain, roundSeq),
      roundType: 'category',
      categoryId,
      left: spectrum.left,
      right: spectrum.right,
      spectrumIndex: index,
    },
    usedSpectrums,
    usedCategories: nextUsedCategories,
    usedCategorySpectrums: { ...usedCategorySpectrums, [categoryId]: usedForCategory },
  }
}

function buildLightningDeciderSetup(players, pools, timers, lastCaptain, previousRoundSeq) {
  const setup = buildLightningRoundSetup(
    players,
    pools,
    timers,
    lastCaptain,
    previousRoundSeq + 1,
  )
  setup.round.isDecider = true
  return setup
}

function scoresBeforeReveal(round, scoresAfter) {
  const afterA = scoresAfter.a ?? 0
  const afterB = scoresAfter.b ?? 0

  if (isLightningRound(round) && !round.isDecider) {
    const pts = round.lightningPoints ?? { a: 0, b: 0 }
    return {
      a: afterA - (pts.a ?? 0),
      b: afterB - (pts.b ?? 0),
    }
  }

  const active = round.activeTeam
  const opposing = opposingTeam(active)
  const band = round.bandPoints ?? round.lastPoints ?? 0
  const bet = round.betPoints ?? 0
  return {
    a: afterA - (active === 'a' ? band : 0) - (opposing === 'a' ? bet : 0),
    b: afterB - (active === 'b' ? band : 0) - (opposing === 'b' ? bet : 0),
  }
}

function buildRoundSetup(
  players,
  activeTeam,
  pools,
  timers,
  lastCaptain = {},
  previousRoundSeq = 0,
  roundType = 'normal',
) {
  const roundSeq = previousRoundSeq + 1
  const usedSpectrums = pools?.usedSpectrums ?? {}
  const usedCategories = pools?.usedCategories ?? {}
  const usedCategorySpectrums = pools?.usedCategorySpectrums ?? {}

  if (roundType === 'lightning') {
    return buildLightningRoundSetup(players, pools, timers, lastCaptain, roundSeq)
  }

  if (roundType === 'category') {
    return buildCategoryRoundSetup(
      players,
      activeTeam,
      usedSpectrums,
      usedCategories,
      usedCategorySpectrums,
      timers,
      lastCaptain,
      roundSeq,
    )
  }

  const normal = buildNormalRoundSetup(
    players,
    activeTeam,
    usedSpectrums,
    timers,
    lastCaptain,
    roundSeq,
  )
  return {
    ...normal,
    usedCategories,
    usedCategorySpectrums,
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
  const roundType = rollNextRoundType(1)
  const setup = buildRoundSetup(players, 'a', {}, timers, {}, 0, roundType)
  const nextActiveTeam = nextActiveTeamAfterScheduling(roundType, 'a')

  const lastCaptain = { a: null, b: null }
  if (isRegularRound(setup.round)) {
    lastCaptain[setup.round.activeTeam] = setup.round.captainId
  }

  await update(roomRef(code), {
    ...updates,
    status: 'playing',
    requiredClientVersion: BUILD_INFO.version,
    scores: { a: 0, b: 0 },
    playerStats: {},
    usedSpectrums: setup.usedSpectrums,
    usedCategories: setup.usedCategories,
    usedCategorySpectrums: setup.usedCategorySpectrums,
    lastCaptain,
    nextActiveTeam,
    winner: null,
    round: setup.round,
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
    guessSubmissions: null,
    guessAverageUsed: null,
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

/** Lightning: captain submits clue for their team only. */
export async function submitLightningClue(code, uid, clue) {
  const trimmed = clue.trim().slice(0, 40)
  if (!trimmed) {
    throw new Error('أدخل تلميحاً')
  }

  const snap = await get(roomRef(code))
  if (!snap.exists()) throw new Error('لا يمكن إرسال التلميح الآن')

  const round = snap.val().round
  const team = lightningCaptainTeam(round, uid)
  if (!round || round.phase !== 'clue' || !team) {
    throw new Error('لا يمكن إرسال التلميح الآن')
  }

  await update(roundRef(code), {
    [`clues/${team}`]: trimmed,
    [`clueFinished/${team}`]: true,
  })
}

/** Host-only: lightning clue phase → guessing (both captains done or timeout). */
export async function beginLightningGuessing(code) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) return

  const room = snap.val()
  const round = room.round
  if (!round || round.phase !== 'clue' || !isLightningRound(round)) return

  const t = normalizeTimers(room.timers)
  const players = playersFromRoom(room)
  const eligible = lightningEligibleGuessers(players, round)
  const { left, right } = getRoundSpectrum(round)

  await update(roundRef(code), {
    phase: 'guessing',
    left,
    right,
    ...phaseTimerFields(t.guessSec),
    dials: initialDials(eligible),
    teamGuesses: { a: null, b: null },
    teamGuessSubmissions: { a: {}, b: {} },
    submitRequested: { a: null, b: null },
    guess: null,
    guesserId: null,
  })
}

/** Host-only: duel clue timer expired — forfeit to reveal (+1 or 0). */
export async function finalizeLightningClueOnTimeout(code) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) return

  const room = snap.val()
  const round = room.round
  if (!round || round.phase !== 'clue' || !isLightningRound(round)) return

  const finishedA = Boolean(round.clueFinished?.a)
  const finishedB = Boolean(round.clueFinished?.b)
  if (finishedA && finishedB) return

  const players = playersFromRoom(room)
  const nameA = players.find((p) => p.id === round.captains?.a)?.name ?? 'القائد'
  const nameB = players.find((p) => p.id === round.captains?.b)?.name ?? 'القائد'

  let ptsA = 0
  let ptsB = 0
  let lightningWinner = null
  let clueTimeoutMessage = null
  let clueTimeoutBoth = false

  if (!finishedA && !finishedB) {
    clueTimeoutBoth = true
    clueTimeoutMessage = `انتهى وقت ${nameA} و${nameB} — لم يُرسل تلميح`
  } else if (!finishedA) {
    ptsB = LIGHTNING_CLUE_TIMEOUT_POINTS
    lightningWinner = 'b'
    clueTimeoutMessage = `انتهى وقت ${nameA}!`
  } else {
    ptsA = LIGHTNING_CLUE_TIMEOUT_POINTS
    lightningWinner = 'a'
    clueTimeoutMessage = `انتهى وقت ${nameB}!`
  }

  const scores = room.scores ?? { a: 0, b: 0 }
  const nextScores = {
    a: (scores.a ?? 0) + ptsA,
    b: (scores.b ?? 0) + ptsB,
  }

  const updates = {
    'round/phase': 'reveal',
    'round/lightningWinner': lightningWinner,
    'round/lightningTieBreak': null,
    'round/lightningExactGuessMatch': null,
    'round/lightningPoints': { a: ptsA, b: ptsB },
    'round/lightningClueTimeoutMessage': clueTimeoutMessage,
    'round/lightningClueTimeoutBoth': clueTimeoutBoth || null,
    'round/bandPoints': ptsA,
    'round/betPoints': 0,
    'round/betCorrect': false,
    'round/phaseReadyAt': null,
    'round/phaseEndsAt': null,
    'round/nextRequested': null,
    'round/submitRequested': null,
  }

  if (!round.isDecider) {
    updates['scores/a'] = nextScores.a
    updates['scores/b'] = nextScores.b
  }

  Object.assign(
    updates,
    collectRevealStatsUpdate(room, {
      ...round,
      lightningPoints: { a: ptsA, b: ptsB },
      bandPoints: ptsA,
    }),
  )

  await update(roomRef(code), updates)
}

async function applyLightningReveal(code, room, round) {
  const guessA = round.teamGuesses?.a?.value ?? 50
  const guessB = round.teamGuesses?.b?.value ?? 50
  const { a: ptsA, b: ptsB, winner, tieBreak, exactGuessMatch } = lightningTeamScores(
    guessA,
    guessB,
    round.targetCenter,
    round.teamGuesses?.a?.lockedAt,
    round.teamGuesses?.b?.lockedAt,
  )

  const scores = room.scores ?? { a: 0, b: 0 }
  const nextScores = {
    a: (scores.a ?? 0) + ptsA,
    b: (scores.b ?? 0) + ptsB,
  }

  const updates = {
    'round/phase': 'reveal',
    'round/lightningWinner': winner,
    'round/lightningTieBreak': tieBreak || null,
    'round/lightningExactGuessMatch': tieBreak && exactGuessMatch ? true : null,
    'round/lightningPoints': { a: ptsA, b: ptsB },
    'round/bandPoints': ptsA,
    'round/betPoints': 0,
    'round/betCorrect': false,
    'round/phaseReadyAt': null,
    'round/phaseEndsAt': null,
    'round/nextRequested': null,
    'round/submitRequested': null,
  }

  if (!round.isDecider) {
    updates['scores/a'] = nextScores.a
    updates['scores/b'] = nextScores.b
  }

  Object.assign(
    updates,
    collectRevealStatsUpdate(room, {
      ...round,
      lightningPoints: { a: ptsA, b: ptsB },
      bandPoints: ptsA,
    }),
  )

  await update(roomRef(code), updates)
}

/** Lightning: both teams locked → reveal with team-distance scoring. */
export async function beginLightningReveal(code) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) return

  const room = snap.val()
  const round = room.round
  if (!round || !isLightningRound(round) || !lightningBothTeamsLocked(round)) return

  await applyLightningReveal(code, room, round)
}

async function finalizeLightningTeamGuess(code, room, round, team) {
  const players = playersFromRoom(room)
  const teamEligible = lightningTeamEligibleGuessers(players, round, team)
  const subs = round.teamGuessSubmissions?.[team] ?? {}
  const resolved = resolveGuessFromSubmissions(teamEligible, subs)
  const teamGuess = {
    guesserId: resolved.guesserId,
    value: resolved.value,
    averageUsed: resolved.averageUsed,
    lockedAt: Date.now(),
  }

  await update(roundRef(code), { [`teamGuesses/${team}`]: teamGuess })

  const nextGuesses = { ...round.teamGuesses, [team]: teamGuess }
  if (nextGuesses.a != null && nextGuesses.b != null) {
    await applyLightningReveal(code, room, { ...round, teamGuesses: nextGuesses })
  }
}

/** Lightning: per-team guess — averaged when 2+ guessers on a team confirm. */
export async function submitLightningGuess(code, uid) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) throw new Error('لا يمكنك التخمين الآن')

  const room = snap.val()
  const round = room.round
  const player = room.players?.[uid]

  if (!round || round.phase !== 'guessing' || !isLightningRound(round)) {
    throw new Error('لا يمكنك التخمين الآن')
  }
  if (!player?.team || (player.team !== 'a' && player.team !== 'b')) {
    throw new Error('لا يمكنك التخمين الآن')
  }
  if (uid === round.captains?.[player.team]) {
    throw new Error('القائد لا يخمّن')
  }
  if (lightningTeamLocked(round, player.team)) {
    throw new Error('انتهى تخمين فريقك')
  }

  const team = player.team
  const teamSubs = round.teamGuessSubmissions?.[team] ?? {}
  if (teamSubs[uid] != null) {
    throw new Error('سبق تأكيد تخمينك')
  }

  const players = playersFromRoom(room)
  const teamEligible = lightningTeamEligibleGuessers(players, round, team)
  const dial = round.dials?.[uid] ?? 50

  if (!usesAverageGuessing(teamEligible.length)) {
    const teamGuess = {
      guesserId: uid,
      value: dial,
      averageUsed: false,
      lockedAt: Date.now(),
    }
    const nextGuesses = { ...round.teamGuesses, [team]: teamGuess }
    await update(roundRef(code), { [`teamGuesses/${team}`]: teamGuess })
    if (nextGuesses.a != null && nextGuesses.b != null) {
      await applyLightningReveal(code, room, { ...round, teamGuesses: nextGuesses })
    }
    return
  }

  const nextTeamSubs = { ...teamSubs, [uid]: dial }
  await update(roundRef(code), { [`teamGuessSubmissions/${team}/${uid}`]: dial })

  if (teamEligible.every((p) => nextTeamSubs[p.id] != null)) {
    const fresh = await get(roomRef(code))
    if (!fresh.exists()) return
    const data = fresh.val()
    await finalizeLightningTeamGuess(code, data, data.round, team)
  }
}

/** Host-only: lightning guess timeout — default 50 for teams without a lock. */
export async function finalizeLightningGuessOnTimeout(code) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) return

  const room = snap.val()
  const round = room.round
  if (!round || round.phase !== 'guessing' || !isLightningRound(round)) return
  if (lightningBothTeamsLocked(round)) {
    await applyLightningReveal(code, room, round)
    return
  }

  const players = playersFromRoom(room)
  const nextGuesses = { ...round.teamGuesses }

  for (const team of ['a', 'b']) {
    if (nextGuesses[team] != null) continue
    const teamEligible = lightningTeamEligibleGuessers(players, round, team)
    const subs = round.teamGuessSubmissions?.[team] ?? {}
    const resolved = resolveGuessFromSubmissions(teamEligible, subs)
    nextGuesses[team] = {
      guesserId: resolved.guesserId,
      value: resolved.value,
      averageUsed: resolved.averageUsed,
      lockedAt: Date.now(),
    }
  }

  await applyLightningReveal(code, room, { ...round, teamGuesses: nextGuesses })
}

function canSwapSpectrumRound(round, uid) {
  return (
    round &&
    round.phase === 'clue' &&
    round.roundType !== 'lightning' &&
    round.captainId === uid &&
    !round.spectrumSwapped &&
    !round.clue?.trim() &&
    round.spectrumIndex != null
  )
}

/** Captain-only: swap spectrum pair once per turn (clue phase, before hint submitted). */
export async function swapCaptainSpectrum(code, uid) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) throw new Error('لا يمكن تغيير الكلمات الآن')

  const data = snap.val()
  const round = data.round
  if (!canSwapSpectrumRound(round, uid)) {
    throw new Error('لا يمكن تغيير الكلمات الآن')
  }

  const originalIndex = round.spectrumIndex
  const originalCategoryId = round.categoryId

  let nextIndex
  let spectrum
  let usedSpectrumsUpdate = null
  let usedCategoryUpdate = null

  if (isCategoryRound(round)) {
    if (!round.categoryId) throw new Error('لا يمكن تغيير الكلمات الآن')

    const categoryUsed = data.usedCategorySpectrums?.[round.categoryId] ?? {}
    const picked = pickAlternativeCategorySpectrum(
      round.categoryId,
      categoryUsed,
      round.spectrumIndex,
    )
    nextIndex = picked.index
    spectrum = picked.spectrum
    usedCategoryUpdate = {
      ...(data.usedCategorySpectrums || {}),
      [round.categoryId]: picked.usedForCategory,
    }
  } else {
    const picked = pickAlternativeSpectrum(data.usedSpectrums || {}, round.spectrumIndex)
    nextIndex = picked.index
    spectrum = picked.spectrum
    usedSpectrumsUpdate = picked.usedSpectrums
  }

  const txResult = await runTransaction(roundRef(code), (current) => {
    if (!canSwapSpectrumRound(current, uid)) return undefined

    if (isCategoryRound(current)) {
      if (current.categoryId !== originalCategoryId || current.spectrumIndex !== originalIndex) {
        return undefined
      }
    } else if (current.spectrumIndex !== originalIndex) {
      return undefined
    }

    return {
      ...current,
      left: spectrum.left,
      right: spectrum.right,
      spectrumIndex: nextIndex,
      spectrumSwapped: true,
    }
  })

  if (!txResult.committed) {
    throw new Error('لا يمكن تغيير الكلمات الآن')
  }

  if (usedCategoryUpdate) {
    await update(roomRef(code), { usedCategorySpectrums: usedCategoryUpdate })
  } else {
    await update(roomRef(code), { usedSpectrums: usedSpectrumsUpdate })
  }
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
  const clamped = clampSpectrumValue(value)
  const snap = await get(roomRef(code))
  if (!snap.exists()) return
  const room = snap.val()
  if (!isEligibleGuesser(room, uid)) return
  const round = room.round
  if (isLightningRound(round)) {
    const player = room.players?.[uid]
    if (lightningTeamLocked(round, player?.team)) return
    if (round.teamGuessSubmissions?.[player?.team]?.[uid] != null) return
  } else {
    if (round?.guess != null) return
    if (round.guessSubmissions?.[uid] != null) return
  }
  await set(dialRef(code, uid), clamped)
}

/**
 * Confirm guess. Single guesser locks immediately; 2+ guessers collect
 * confirmations and average them when all confirm or on timeout.
 */
export async function submitGuess(code, uid) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) throw new Error('لا يمكنك التخمين الآن')

  const room = snap.val()
  const round = room.round
  const player = room.players?.[uid]

  if (!round || round.phase !== 'guessing' || isLightningRound(round)) {
    throw new Error('لا يمكنك التخمين الآن')
  }
  if (!player || player.team !== round.activeTeam || uid === round.captainId) {
    throw new Error('لا يمكنك التخمين الآن')
  }
  if (round.guess != null) {
    throw new Error('انتهت مرحلة التخمين')
  }

  const players = playersFromRoom(room)
  const eligible = eligibleGuessers(players, round.activeTeam, round.captainId)
  const dial = round.dials?.[uid] ?? 50

  if (usesAverageGuessing(eligible.length)) {
    if (round.guessSubmissions?.[uid] != null) {
      throw new Error('سبق تأكيد تخمينك')
    }

    const nextSubs = { ...(round.guessSubmissions ?? {}), [uid]: dial }
    await update(roundRef(code), { [`guessSubmissions/${uid}`]: dial })

    if (eligible.every((p) => nextSubs[p.id] != null)) {
      const resolved = resolveActiveTeamGuess(room, { ...round, guessSubmissions: nextSubs })
      await advanceActiveTeamToBetting(code, room, resolved)
    }
    return
  }

  const resolved = {
    guess: dial,
    guesserId: uid,
    guessAverageUsed: false,
    lastPoints: scoreBand(dial, round.targetCenter),
  }
  await advanceActiveTeamToBetting(code, room, resolved)
}

/** Host-only: all multi-guessers confirmed — advance to betting. */
export async function finalizeAverageGuessWhenReady(code) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) return

  const room = snap.val()
  const round = room.round
  if (!round || round.phase !== 'guessing' || isLightningRound(round) || round.guess != null) {
    return
  }

  const players = playersFromRoom(room)
  const eligible = eligibleGuessers(players, round.activeTeam, round.captainId)
  if (!usesAverageGuessing(eligible.length)) return

  const subs = round.guessSubmissions ?? {}
  if (!eligible.every((p) => subs[p.id] != null)) return

  const resolved = resolveActiveTeamGuess(room, round)
  await advanceActiveTeamToBetting(code, room, resolved)
}

/** Host-only: guess timer expired — reveal if nobody confirmed; else use confirmations only. */
export async function finalizeGuessOnTimeout(code) {
  const snap = await get(roomRef(code))
  if (!snap.exists()) return

  const room = snap.val()
  const round = room.round
  if (!round || round.phase !== 'guessing' || round.guess != null) return
  if (isLightningRound(round)) return

  const players = playersFromRoom(room)
  const eligible = eligibleGuessers(players, round.activeTeam, round.captainId)
  const confirmed = eligibleGuessSubmissions(round, eligible)

  if (confirmed.length === 0) {
    await advanceToGuessTimeoutReveal(code, room, round)
    return
  }

  const resolved = resolveConfirmedTeamGuess(room, round)
  await advanceActiveTeamToBetting(code, room, resolved)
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
    ...collectRevealStatsUpdate(data, { ...round, bandPoints }),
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

  if (round.isDecider) {
    const deciderWinner = round.lightningWinner
    if (deciderWinner) {
      await update(roomRef(code), {
        status: 'finished',
        winner: deciderWinner,
        round: null,
      })
      return true
    }
    if (!deciderWinner) {
      const players = Object.entries(data.players ?? {}).map(([id, p]) => ({ id, ...p }))
      const pools = {
        usedSpectrums: data.usedSpectrums || {},
        usedCategories: data.usedCategories || {},
        usedCategorySpectrums: data.usedCategorySpectrums || {},
      }
      const setup = buildLightningDeciderSetup(
        players,
        pools,
        data.timers,
        data.lastCaptain ?? {},
        round.roundSeq ?? 0,
      )
      await update(roomRef(code), {
        round: setup.round,
        usedSpectrums: setup.usedSpectrums,
        usedCategories: setup.usedCategories,
        usedCategorySpectrums: setup.usedCategorySpectrums,
        'lastCaptain/a': setup.round.captains.a,
        'lastCaptain/b': setup.round.captains.b,
      })
      return true
    }
  }

  const before = scoresBeforeReveal(round, scores)
  if (bothCrossedTargetSimultaneously(before, scores, data.targetScore)) {
    const players = Object.entries(data.players ?? {}).map(([id, p]) => ({ id, ...p }))
    const pools = {
      usedSpectrums: data.usedSpectrums || {},
      usedCategories: data.usedCategories || {},
      usedCategorySpectrums: data.usedCategorySpectrums || {},
    }
    const setup = buildLightningDeciderSetup(
      players,
      pools,
      data.timers,
      data.lastCaptain ?? {},
      round.roundSeq ?? 0,
    )
    await update(roomRef(code), {
      round: setup.round,
      usedSpectrums: setup.usedSpectrums,
      usedCategories: setup.usedCategories,
      usedCategorySpectrums: setup.usedCategorySpectrums,
      'lastCaptain/a': setup.round.captains.a,
      'lastCaptain/b': setup.round.captains.b,
    })
    return true
  }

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

  let pendingRegularTeam = pendingRegularTeamAfterRound(round, data)
  if (teamPlayersSorted(players, pendingRegularTeam).length === 0) {
    pendingRegularTeam = opposingTeam(pendingRegularTeam)
  }
  if (teamPlayersSorted(players, pendingRegularTeam).length === 0) {
    return false
  }

  const pools = {
    usedSpectrums: data.usedSpectrums || {},
    usedCategories: data.usedCategories || {},
    usedCategorySpectrums: data.usedCategorySpectrums || {},
  }
  const roundType = rollNextRoundType((round.roundSeq ?? 0) + 1)
  const lastCaptain = lastCaptainStateAfterRound(round, data.lastCaptain)
  const setup = buildRoundSetup(
    players,
    pendingRegularTeam,
    pools,
    data.timers,
    lastCaptain,
    round.roundSeq ?? 0,
    roundType,
  )

  const nextActiveTeam = nextActiveTeamAfterScheduling(roundType, pendingRegularTeam)

  const updates = {
    round: setup.round,
    usedSpectrums: setup.usedSpectrums,
    usedCategories: setup.usedCategories,
    usedCategorySpectrums: setup.usedCategorySpectrums,
    nextActiveTeam,
    ...lastCaptainUpdatesForNewRound(setup.round),
  }

  await update(roomRef(code), updates)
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
    usedCategories: null,
    usedCategorySpectrums: null,
    lastCaptain: null,
    nextActiveTeam: null,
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
