async function request(path) {
  const response = await fetch(`/api${path}`, {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  })

  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.message || 'Unable to load the audit log.')
  }

  return response.json()
}

export async function fetchAuditLogs(filters) {
  const query = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value) query.set(key, value)
  })
  const { logs } = await request(`/audit-logs?${query.toString()}`)
  return logs
}
