import { useEffect, useState } from 'react'
import { DashboardLayout } from '../../shared/components/DashboardLayout.jsx'
import { fetchAuditLogs } from './auditLogStore.js'

const initialFilters = { search: '', from: '', to: '' }

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function statusStyle(status) {
  if (status >= 500) return 'bg-red-100 text-red-800'
  if (status >= 400) return 'bg-amber-100 text-amber-800'
  return 'bg-emerald-100 text-emerald-800'
}

function AuditLogTable({ logs }) {
  if (!logs.length) {
    return <p className="p-6 text-center text-sm text-[#718096]">No audit events match these filters.</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[70rem] text-left text-sm">
        <thead className="border-b border-[#e5ebf2] bg-[#f8fafc] text-xs uppercase tracking-wide text-[#718096]">
          <tr>
            <th className="px-4 py-3 font-bold">Time</th>
            <th className="px-4 py-3 font-bold">Actor</th>
            <th className="px-4 py-3 font-bold">System action</th>
            <th className="px-4 py-3 font-bold">Request</th>
            <th className="px-4 py-3 font-bold">Result</th>
            <th className="px-4 py-3 font-bold">IP address</th>
            <th className="px-4 py-3 font-bold">Details</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#edf1f5]">
          {logs.map((log) => (
            <tr key={log.id} className="align-top text-[#52657d]">
              <td className="whitespace-nowrap px-4 py-3">{formatDate(log.created_at)}</td>
              <td className="px-4 py-3">
                <p className="font-semibold text-[#102d54]">{log.actor_username || 'Unauthenticated'}</p>
                <p className="mt-1 text-xs">{log.actor_role || 'Unknown role'}</p>
              </td>
              <td className="max-w-[22rem] break-words px-4 py-3 font-mono text-xs text-[#102d54]">{log.event}</td>
              <td className="px-4 py-3">
                <p className="font-semibold">{log.method}</p>
                <p className="mt-1 max-w-xs break-all font-mono text-xs">{log.path}</p>
              </td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusStyle(log.status_code)}`}>
                  {log.status_code}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{log.ip_address || '—'}</td>
              <td className="px-4 py-3">
                <details>
                  <summary className="cursor-pointer font-semibold text-[#1d5b9e]">View details</summary>
                  <div className="mt-2 max-w-xs space-y-2 break-all text-xs">
                    <p><strong>Browser:</strong> {log.user_agent || 'Not provided'}</p>
                    <p><strong>Context:</strong> {log.context ? JSON.stringify(log.context) : 'No route parameters'}</p>
                  </div>
                </details>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SystemAdminDashboard({ username }) {
  const [filters, setFilters] = useState(initialFilters)
  const [appliedFilters, setAppliedFilters] = useState(initialFilters)
  const [page, setPage] = useState(1)
  const [result, setResult] = useState({ data: [], current_page: 1, last_page: 1, total: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const query = { ...appliedFilters, page: String(page) }

    fetchAuditLogs(query)
      .then((logs) => {
        if (active) {
          setResult(logs)
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [appliedFilters, page])

  function applyFilters(event) {
    event.preventDefault()
    setIsLoading(true)
    setPage(1)
    setAppliedFilters({ ...filters })
  }

  function changePage(nextPage) {
    setIsLoading(true)
    setPage(nextPage)
  }

  return (
    <DashboardLayout roleId="system-admin" username={username} dashboardLabel="Audit log">
      <main>
        <div className="mb-6">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-[#e09f1f]">System security</p>
          <h1 className="text-3xl font-bold text-[#102d54] sm:text-4xl">Audit log</h1>
          <p className="mt-2 max-w-3xl text-sm text-[#718096]">
            Review authenticated changes, sensitive data access, authentication events, and failed requests from signed-in users.
            Passwords, tokens, and request bodies are never stored in this log.
          </p>
        </div>

        <section className="rounded-2xl border border-[#e5ebf2] bg-white p-5 shadow-[0_8px_24px_rgba(16,45,84,0.05)] sm:p-6">
          <form onSubmit={applyFilters} className="mb-5 grid gap-3 md:grid-cols-[minmax(12rem,1fr)_auto_auto_auto] md:items-end">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-[#52657d]">Search activity</span>
              <input
                type="search"
                value={filters.search}
                onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
                placeholder="Actor, action, path or IP address"
                className="min-h-10 w-full rounded-lg border border-[#dce4ee] bg-[#fbfcfe] px-3 py-2 text-sm outline-none focus:border-[#1d5b9e]"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-[#52657d]">From</span>
              <input
                type="date"
                value={filters.from}
                onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))}
                className="min-h-10 rounded-lg border border-[#dce4ee] bg-[#fbfcfe] px-3 py-2 text-sm outline-none focus:border-[#1d5b9e]"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-[#52657d]">To</span>
              <input
                type="date"
                value={filters.to}
                onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))}
                className="min-h-10 rounded-lg border border-[#dce4ee] bg-[#fbfcfe] px-3 py-2 text-sm outline-none focus:border-[#1d5b9e]"
              />
            </label>
            <button type="submit" className="min-h-10 rounded-lg bg-[#102d54] px-5 py-2 text-sm font-bold text-white hover:bg-[#1d5b9e]">
              Filter
            </button>
          </form>

          {error && <p className="mb-4 rounded-lg border border-[#f2c5c2] bg-[#fff7f6] p-3 text-sm text-[#c2413b]" role="alert">{error}</p>}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#718096]">
            <p>{isLoading ? 'Loading activity…' : `${result.total} audit events`}</p>
            <p>Page {result.current_page} of {result.last_page}</p>
          </div>
          <div className="overflow-hidden rounded-lg border border-[#e5ebf2]">
            {isLoading ? (
              <p className="p-6 text-center text-sm text-[#718096]">Loading audit events…</p>
            ) : (
              <AuditLogTable logs={result.data} />
            )}
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => changePage(page - 1)}
              disabled={isLoading || page <= 1}
              className="rounded-lg border border-[#dce4ee] px-4 py-2 text-sm font-semibold text-[#52657d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => changePage(page + 1)}
              disabled={isLoading || page >= result.last_page}
              className="rounded-lg border border-[#dce4ee] px-4 py-2 text-sm font-semibold text-[#52657d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </section>
      </main>
    </DashboardLayout>
  )
}

export default SystemAdminDashboard
