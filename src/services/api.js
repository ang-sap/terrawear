export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function safeReadUser(storage) {
  try {
    return JSON.parse(storage.getItem('user') || 'null')
  } catch {
    return null
  }
}

export function getStoredSession() {
  const localToken = localStorage.getItem('token')
  if (localToken) {
    return {
      token: localToken,
      storage: localStorage,
      user: safeReadUser(localStorage),
    }
  }

  const sessionToken = sessionStorage.getItem('token')
  if (sessionToken) {
    return {
      token: sessionToken,
      storage: sessionStorage,
      user: safeReadUser(sessionStorage),
    }
  }

  return { token: null, storage: null, user: null }
}

export async function apiRequest(path, options = {}) {
  const { auth = true, headers = {}, ...requestOptions } = options
  const requestHeaders = { ...headers }
  const session = getStoredSession()

  if (auth && session.token) {
    requestHeaders.Authorization = `Bearer ${session.token}`
  }

  if (requestOptions.body && !(requestOptions.body instanceof FormData)) {
    requestHeaders['Content-Type'] = 'application/json'
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...requestOptions,
    headers: requestHeaders,
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error(data.message || 'The request could not be completed.')
    error.status = response.status
    error.data = data
    throw error
  }

  return data
}
