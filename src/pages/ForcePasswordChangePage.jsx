import { useState } from 'react'
import { changePassword, clearSession } from '../features/auth/auth.js'

function ForcePasswordChangePage({ user }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)

    try {
      const updatedUser = await changePassword(currentPassword, password, passwordConfirmation)
      window.location.assign(`/dashboard/${updatedUser.role}`)
    } catch (changeError) {
      setError(Object.values(changeError.errors || {}).flat()[0] || changeError.message)
      setIsSaving(false)
    }
  }

  async function handleLogout() {
    await clearSession()
    window.location.assign('/login')
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#eef4f8] p-5">
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-2xl border border-[#e0e7ec] bg-white p-6 shadow-[0_8px_24px_rgba(16,45,84,0.12)] sm:p-8">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#e09f1f]">Secure your account</p>
        <h1 className="text-2xl font-bold text-[#102d54]">Change your temporary password</h1>
        <p className="mt-2 text-sm text-[#718096]">
          You must set a new password before accessing your {user.role === 'section-head' ? 'Section Head' : 'dashboard'}.
        </p>

        <div className="mt-6 grid gap-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#52657d]">Temporary password</span>
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              required
              className="min-h-10 w-full rounded-lg border border-[#dce4ee] bg-[#fbfcfe] px-3 py-2 text-sm outline-none focus:border-[#1d5b9e]"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#52657d]">New password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
              className="min-h-10 w-full rounded-lg border border-[#dce4ee] bg-[#fbfcfe] px-3 py-2 text-sm outline-none focus:border-[#1d5b9e]"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#52657d]">Confirm new password</span>
            <input
              type="password"
              value={passwordConfirmation}
              onChange={(event) => setPasswordConfirmation(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
              className="min-h-10 w-full rounded-lg border border-[#dce4ee] bg-[#fbfcfe] px-3 py-2 text-sm outline-none focus:border-[#1d5b9e]"
            />
          </label>
        </div>

        {error && <p className="mt-4 rounded-lg bg-[#fff7f6] p-3 text-sm text-[#c2413b]" role="alert">{error}</p>}

        <div className="mt-6 flex items-center justify-between gap-3">
          <button type="button" onClick={handleLogout} className="rounded-lg border border-[#dce4ee] px-4 py-2 text-sm font-semibold text-[#52657d] hover:border-[#1d5b9e]">
            Sign out
          </button>
          <button type="submit" disabled={isSaving} className="rounded-lg bg-[#102d54] px-5 py-2 text-sm font-bold text-white hover:bg-[#1d5b9e] disabled:cursor-wait disabled:opacity-70">
            {isSaving ? 'Saving...' : 'Change password'}
          </button>
        </div>
      </form>
    </main>
  )
}

export default ForcePasswordChangePage
