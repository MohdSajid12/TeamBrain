const TOKEN_KEY = 'teambrain_token'

// "Remember me" keeps the token in localStorage; otherwise it lives only for the browser session.
export const tokenStorage = {
  get() {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY)
  },
  set(token, remember) {
    this.clear()
    ;(remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token)
  },
  // Replace the token in whichever storage currently holds it
  replace(token) {
    const remember = Boolean(localStorage.getItem(TOKEN_KEY))
    this.set(token, remember)
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(TOKEN_KEY)
  },
}
