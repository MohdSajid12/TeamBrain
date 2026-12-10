// Mirrors the backend password rule so users get instant feedback
export function validatePassword(password) {
  if (!password || password.length < 8) return 'Password must be at least 8 characters'
  if (password.length > 128) return 'Password must be at most 128 characters'
  if (!/[A-Za-z]/.test(password)) return 'Password must contain a letter'
  if (!/\d/.test(password)) return 'Password must contain a number'
  return null
}

export const isEmail = (value) => /^\S+@\S+\.\S+$/.test(value)
