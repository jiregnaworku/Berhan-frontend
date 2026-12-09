export async function fetchAmbassadors() {
  const response = await fetch('/api/ambassadors', {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  })

  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.message || 'Unable to load ambassadors.')
  }

  const { ambassadors } = await response.json()
  return ambassadors
}

export async function fetchAmbassadorOptions({ search = '', page = 1 } = {}) {
  const params = new URLSearchParams({ page: String(page) })
  if (search.trim()) params.set('search', search.trim())

  const response = await fetch(`/api/ambassadors/options?${params}`, {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  })

  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.message || 'Unable to load ambassadors.')
  }

  return response.json()
}
