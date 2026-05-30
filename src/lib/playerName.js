export const NAME_KEY = 'mawja_player_name'

export function rememberPlayerName(name) {
  const trimmed = name.trim()
  if (trimmed) {
    sessionStorage.setItem(NAME_KEY, trimmed)
  }
}

export function getSavedPlayerName() {
  return sessionStorage.getItem(NAME_KEY)?.trim() ?? ''
}
