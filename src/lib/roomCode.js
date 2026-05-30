const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateRoomCode() {
  let code = ''
  for (let i = 0; i < 4; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  }
  return code
}

export function isValidRoomCode(code) {
  if (!code || code.length !== 4) return false
  return [...code.toUpperCase()].every((ch) => CODE_CHARS.includes(ch))
}

export function normalizeRoomCode(code) {
  return code.trim().toUpperCase()
}
