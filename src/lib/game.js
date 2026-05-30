import { get, onValue, ref, runTransaction, set, update } from 'firebase/database'
import { db } from '../firebase'
import { generateRoomCode } from './roomCode'

function playerRef(code, uid) {
  return ref(db, `game/${code}/players/${uid}`)
}

function roomRef(code) {
  return ref(db, `game/${code}`)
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
  const trimmedCode = code.trim().toUpperCase()
  const trimmedName = name.trim()

  if (!trimmedCode || trimmedCode.length !== 4) {
    throw new Error('رمز الغرفة يجب أن يكون 4 أحرف')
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

export async function startGame(code) {
  await update(roomRef(code), { status: 'playing' })
}

export function subscribeToRoom(code, callback, onError) {
  return onValue(roomRef(code), (snapshot) => {
    callback(snapshot.exists() ? snapshot.val() : null)
  }, onError)
}
