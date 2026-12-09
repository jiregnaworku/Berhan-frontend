import { useEffect, useState } from 'react'
import { useDashboardToast } from '../../shared/components/dashboardToast.js'
import {
  fetchPreventiveOperations,
  preventiveDocumentUrl,
  preventiveTrainingDocumentUrl,
  submitPreventiveOperation,
} from '../service-desk-manager/preventiveStore.js'

function PreventiveSchedule() {
  const { notify } = useDashboardToast()
  const [schedules, setSchedules] = useState([])
  const [documents, setDocuments] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [submittingId, setSubmittingId] = useState(null)
  const [error, setError] = useState('')
  const hasScheduledSchedules = schedules.some((schedule) => schedule.status === 'scheduled')

  useEffect(() => {
    fetchPreventiveOperations()
      .then(setSchedules)
      .catch((loadError) => {
        setError(loadError.message)
        notify(loadError.message)
      })
      .finally(() => setIsLoading(false))
  }, [notify])

  useEffect(() => {
    if (!hasScheduledSchedules) return undefined

    const interval = window.setInterval(() => {
      fetchPreventiveOperations()
        .then(setSchedules)
        .catch((loadError) => {
          setError(loadError.message)
          notify(loadError.message)
        })
    }, 30000)

    return () => window.clearInterval(interval)
  }, [hasScheduledSchedules, notify])

  function setFile(scheduleId, field, file) {
    setDocuments((current) => ({
      ...current,
      [scheduleId]: { ...current[scheduleId], [field]: file },
    }))
  }

  async function handleSubmit(event, schedule) {
    event.preventDefault()
    const files = documents[schedule.id] || {}
    if (!files.document || !files.trainingDocument) {
      setError('Select both the preventive report PDF and the training PDF.')
      return
    }

    setError('')
    setSubmittingId(schedule.id)
    try {
      const saved = await submitPreventiveOperation(schedule.id, files.document, files.trainingDocument)
      setSchedules((current) => current.map((item) => item.id === saved.id ? saved : item))
      notify('Preventive documents submitted successfully.', 'success')
    } catch (submitError) {
      const message = Object.values(submitError.errors || {}).flat()[0] || submitError.message
      if (submitError.status === 422) {
        fetchPreventiveOperations()
          .then(setSchedules)
          .catch((loadError) => {
            setError(loadError.message)
            notify(loadError.message)
          })
      }
      setError(message)
      notify(message)
    } finally {
      setSubmittingId(null)
    }
  }

  return (
    <main>
      <div className="mb-6 border-b border-[#d7e1e8] pb-5">
        <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-[#e09f1f]">Ambassador workspace</p>
        <h1 className="text-2xl font-bold text-[#102d54]">Preventive Schedule</h1>
        <p className="mt-1 text-sm text-[#718096]">View your assigned preventive work and submit its scanned report and training PDF.</p>
      </div>
      {error && <p className="mb-4 rounded-md border border-[#f2c5c2] bg-[#fff7f6] p-3 text-sm text-[#c2413b]" role="alert">{error}</p>}
      {isLoading ? (
        <p className="rounded-md border border-[#d7e1e8] bg-white p-4 text-sm text-[#718096]">Loading your preventive schedules...</p>
      ) : schedules.length === 0 ? (
        <p className="rounded-md border border-[#d7e1e8] bg-white p-4 text-sm text-[#718096]">You do not have any preventive schedules yet.</p>
      ) : (
        <div className="grid gap-4">
          {schedules.map((schedule) => (
            <section key={schedule.id} className="rounded-lg border border-[#d7e1e8] bg-white p-5 shadow-[0_3px_10px_rgba(16,45,84,0.06)]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#102d54]">{schedule.branchName}</h2>
                  <p className="mt-1 text-sm text-[#52657d]">Scheduled date: <strong>{schedule.operationDate}</strong></p>
                  <p className="mt-1 text-sm text-[#52657d]">Car status: <strong>{schedule.carStatus === 'allowed' ? 'Allowed' : 'Not allowed'}</strong></p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${schedule.status === 'completed' ? 'bg-[#e6f5ed] text-[#176b49]' : 'bg-[#fff4d6] text-[#815b00]'}`}>{schedule.status === 'completed' ? 'Completed' : 'Scheduled'}</span>
              </div>
              {schedule.status === 'completed' ? (
                <div className="mt-5 border-t border-[#edf1f5] pt-4">
                  <p className="text-sm text-[#52657d]">Submitted by {schedule.submittedByName || schedule.ambassadorName}{schedule.completedAt ? ` on ${new Date(schedule.completedAt).toLocaleString()}` : ''}.</p>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-[#1d5b9e]">
                    <a href={preventiveDocumentUrl(schedule.id)} target="_blank" rel="noreferrer" className="hover:underline">View preventive PDF</a>
                    <a href={preventiveTrainingDocumentUrl(schedule.id)} target="_blank" rel="noreferrer" className="hover:underline">View training PDF</a>
                  </div>
                </div>
              ) : (
                <form onSubmit={(event) => handleSubmit(event, schedule)} className="mt-5 border-t border-[#edf1f5] pt-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="text-xs font-bold text-[#52657d]">Scanned preventive report (PDF)<input type="file" accept=".pdf,application/pdf" required onChange={(event) => setFile(schedule.id, 'document', event.target.files?.[0] || null)} className="mt-1 block w-full text-sm font-normal" /></label>
                    <label className="text-xs font-bold text-[#52657d]">Training document (PDF)<input type="file" accept=".pdf,application/pdf" required onChange={(event) => setFile(schedule.id, 'trainingDocument', event.target.files?.[0] || null)} className="mt-1 block w-full text-sm font-normal" /></label>
                  </div>
                  <button type="submit" disabled={submittingId === schedule.id} className="mt-4 rounded-md bg-[#102d54] px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{submittingId === schedule.id ? 'Submitting...' : 'Submit preventive documents'}</button>
                </form>
              )}
            </section>
          ))}
        </div>
      )}
    </main>
  )
}

export default PreventiveSchedule
