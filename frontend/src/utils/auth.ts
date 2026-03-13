const TOKEN_KEY = 'qa-community-token'

export function hasAuthToken() {
  if (typeof window === 'undefined') {
    return false
  }

  return Boolean(window.localStorage.getItem(TOKEN_KEY))
}

export function getAuthToken() {
  if (typeof window === 'undefined') {
    return null
  }

  return window.localStorage.getItem(TOKEN_KEY)
}

export function setAuthToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token)
}

export function clearAuthToken() {
  window.localStorage.removeItem(TOKEN_KEY)
}

export function getTokenKey() {
  return TOKEN_KEY
}
