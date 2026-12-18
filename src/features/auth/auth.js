const SESSION_KEY = 'berhan-authenticated'

export function getAuthenticatedUser() {
  try {
    const user = JSON.parse(sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY))
    return user && user.role && user.username ? user : null
  } catch {
    return null
  }
}

function saveAuthenticatedUser(user) {
  const session = {
    username: user.username,
    role: user.role,
    must_change_password: Boolean(user.must_change_password),
  }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export async function authenticateUser(username, password) {
  const response = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username: username.trim(), password }),
  })

  if (!response.ok) {
    const error = new Error('Unable to sign in.')
    error.status = response.status
    throw error
  }

  const { user } = await response.json()
  return saveAuthenticatedUser(user)
}

export async function changePassword(currentPassword, password, passwordConfirmation) {
  const response = await fetch('/api/change-password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      current_password: currentPassword,
      password,
      password_confirmation: passwordConfirmation,
    }),
  })

  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const error = new Error(body.message || 'Unable to change your password.')
    error.errors = body.errors || {}
    error.status = response.status
    throw error
  }

  const { user } = await response.json()
  return saveAuthenticatedUser(user)
}

export async function clearSession() {
  try {
    await fetch('/api/logout', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
  } finally {
    sessionStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(SESSION_KEY)
  }
}
