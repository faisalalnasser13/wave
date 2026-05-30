import { get, onValue, ref, runTransaction, set, update } from 'firebase/database'
import { db } from '../firebase'
import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from './roomCode'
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

function pickCaptain(players, team) {
  const teamPlayers = players.filter((p) => p.team === team)
  if (teamPlayers.length === 0) {
    throw new Error('لا يوجد لاعبون في الفريق')
  }
  return teamPlayers[Math.floor(Math.random() * teamPlayers.length)].id
}

function pickSpectrum(usedSpectrums = {}) {
  const used = new Set(Object.keys(usedSpectrums).map(Number))
  const available = SPECTRUMS.map((_, index) => index).filter((i) => !used.has(i))
  if (available.length === 0) {
    throw new Error('نفدت البطاقات')
  }
  const index = available[Math.floor(Math.random() * available.length)]
  return { index, ...SPECTRUMS[index] }
}

function buildRoundSetup(players, activeTeam, usedSpectrums, timers) {
  const t = normalizeTimers(timers)
  const spectrum = pickSpectrum(usedSpectrums)
  return {
    activeTeam,
    captainId: pickCaptain(players, activeTeam),
    phase: 'clue',
    left: spectrum.left,
    right: spectrum.right,
    spectrumIndex: spectrum.index,
    targetCenter: Math.floor(Math.random() * 101),
    clue: '',
    clueFinished: null,
    phaseEndsAt: phaseEndTimestamp(t.clueSec),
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
        players: {
          [uid]: { name: trimmedName, isHost: true, team: null },
        },
      }
    })

    if (result.committed) {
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
  if (room.status !== 'lobby') {
    throw new Error('اللعبة بدأت بالفعل')
  }

  const existing = room.players?.[uid]
  if (existing) {
    await update(playerRef(trimmedCode, uid), { name: trimmedName })
    return trimmedCode
  }

  await set(playerRef(trimmedCode, uid), {
    name: trimmedName,
    isHost: false,
    team: null,
  })

  return trimmedCode
}

export async function setPlayerTeam(code, uid, team) {
  await update(playerRef(code, uid), { team })
}

/** Host-only: update timer settings before the game starts. */
export async function setRoomTimers(code, timers) {
  await update(roomRef(code), { timers: normalizeTimers(timers) })
}

/** Host-only: start game and set up the first round. */
export async function startGame(code, players, timers) {
  const round = buildRoundSetup(players, 'a', {}, timers)
  await update(roomRef(code), {
    status: 'playing',
    usedSpectrums: { [round.spectrumIndex]: true },
    round,
  })
}

/** Host-only: clue phase → guessing. */
export async function beginGuessing(code, timers) {
  const t = normalizeTimers(timers)
  await update(roundRef(code), {
    phase: 'guessing',
    phaseEndsAt: phaseEndTimestamp(t.guessSec),
    clueFinished: null,
  })
}

/** Captain submits clue; host client advances when clueFinished is set. */
export async function submitClue(code, clue) {
  const trimmed = clue.trim().slice(0, 40)
  if (!trimmed) {
    throw new Error('أدخل تلميحاً')
  }
  await update(roundRef(code), { clue: trimmed, clueFinished: true })
}

/** Host-only: clue timer expired with no clue — no points, next team's turn. */
export async function skipClueToNextTeam(code, room) {
  const players = Object.entries(room.players).map(([id, player]) => ({
    id,
    ...player,
  }))
  const nextTeam = room.round.activeTeam === 'a' ? 'b' : 'a'
  const usedSpectrums = room.usedSpectrums || {}
  const round = buildRoundSetup(players, nextTeam, usedSpectrums, room.timers)

  await update(roomRef(code), {
    usedSpectrums: { ...usedSpectrums, [round.spectrumIndex]: true },
    round,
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
