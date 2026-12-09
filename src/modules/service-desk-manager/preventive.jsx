import { useEffect, useState } from 'react'
import { useDashboardToast } from '../../shared/components/dashboardToast.js'
import { fetchAmbassadorOptions } from './ambassadorStore.js'
import { fetchBranches } from '../ambassador/branchStore.js'
import {
  createPreventiveOperation,
  deletePreventiveOperation,
  fetchPreventiveOperations,
  managerSubmitPreventiveOperation,
  preventiveDocumentUrl,
  preventiveTrainingDocumentUrl,
  updatePreventiveOperation,
} from './preventiveStore.js'

const emptyForm = { ambassadorIds: [], branchId: '', operationDate: '', carStatus: 'allowed' }

function mergeAmbassadors(current, incoming) {
  const byId = new Map(current.map((ambassador) => [String(ambassador.id), ambassador]))
  incoming.forEach((ambassador) => byId.set(String(ambassador.id), ambassador))
  return Array.from(byId.values())
}

function ambassadorDisplayName(ambassador) {
  return ambassador.name || `${ambassador.first_name || ''} ${ambassador.last_name || ''}`.trim() || ambassador.username
}

function AmbassadorMultiSelect({ selectedIds, onChange, initialSelectedAmbassadors = [], singleSelect = false }) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [options, setOptions] = useState([])
  const [knownAmbassadors, setKnownAmbassadors] = useState(initialSelectedAmbassadors)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState('')
  const selectedAmbassadors = knownAmbassadors.filter((ambassador) => selectedIds.includes(String(ambassador.id)))

  useEffect(() => {
    let isCurrent = true
    const timeout = window.setTimeout(() => {
      setIsLoading(true)
      setLoadError('')
      fetchAmbassadorOptions({ search, page: 1 })
        .then((result) => {
          if (!isCurrent) return
          setOptions(result.ambassadors)
          setKnownAmbassadors((current) => mergeAmbassadors(current, result.ambassadors))
          setPage(result.page)
          setHasMore(result.hasMore)
        })
        .catch((error) => {
          if (isCurrent) setLoadError(error.message)
        })
        .finally(() => {
          if (isCurrent) setIsLoading(false)
        })
    }, 250)

    return () => {
      isCurrent = false
      window.clearTimeout(timeout)
    }
  }, [search])

  async function loadMore() {
    setIsLoadingMore(true)
    setLoadError('')
    try {
      const result = await fetchAmbassadorOptions({ search, page: page + 1 })
      setOptions((current) => [...current, ...result.ambassadors])
      setKnownAmbassadors((current) => mergeAmbassadors(current, result.ambassadors))
      setPage(result.page)
      setHasMore(result.hasMore)
    } catch (error) {
      setLoadError(error.message)
    } finally {
      setIsLoadingMore(false)
    }
  }

  function toggleAmbassador(id) {
    const ambassadorId = String(id)
    const isSelected = selectedIds.includes(ambassadorId)
    let nextSelection
    if (singleSelect) {
      nextSelection = isSelected ? [] : [ambassadorId]
    } else {
      nextSelection = isSelected
        ? selectedIds.filter((selectedId) => selectedId !== ambassadorId)
        : [...selectedIds, ambassadorId]
    }
    onChange(nextSelection)
    if (singleSelect) setIsOpen(false)
  }

  return (
    <div className="relative mt-1">
      <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-md border border-[#dce4ee] bg-white p-2">
        {selectedAmbassadors.length === 0
          ? <span className="text-sm font-normal text-[#718096]">No ambassadors selected</span>
          : selectedAmbassadors.map((ambassador) => (
            <span key={ambassador.id} className="inline-flex items-center gap-1 rounded-full bg-[#e8f0fb] px-2.5 py-1 text-xs font-semibold text-[#1d5b9e]">
              {ambassadorDisplayName(ambassador)}
              <button type="button" onClick={() => toggleAmbassador(ambassador.id)} aria-label={`Remove ${ambassadorDisplayName(ambassador)} from schedule`} className="rounded-full px-1 text-[#52657d] hover:bg-white">×</button>
            </span>
          ))}
        <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen((open) => !open)} className="ml-auto rounded px-2 py-1 text-xs font-bold text-[#1d5b9e] hover:bg-[#f5f8fa]">
          {isOpen ? 'Done' : 'Choose ambassadors'}
        </button>
      </div>
      {isOpen && (
        <div role="group" aria-label="Choose ambassadors" className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-[#d6e0ea] bg-white p-2 shadow-lg">
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ambassadors" aria-label="Search ambassadors" className="mb-2 h-9 w-full rounded border border-[#dce4ee] px-3 text-sm font-normal" />
          {isLoading && <p className="px-3 py-2 text-sm text-[#718096]">Loading ambassadors...</p>}
          {loadError && <p className="px-3 py-2 text-sm text-[#c2413b]" role="alert">{loadError}</p>}
          {options.map((ambassador) => {
            const name = ambassadorDisplayName(ambassador)
            const checked = selectedIds.includes(String(ambassador.id))
            return (
              <label key={ambassador.id} className={`flex cursor-pointer items-center gap-3 rounded px-3 py-2 text-sm ${checked ? 'bg-[#fff4d6] font-semibold text-[#102d54]' : 'text-[#52657d] hover:bg-[#f5f8fa]'}`}>
                <input type="checkbox" checked={checked} onChange={() => toggleAmbassador(ambassador.id)} className="h-4 w-4 accent-[#1d5b9e]" />
                <span className="flex-1">{name}</span>
                {checked && <span aria-hidden="true" className="font-bold text-[#1d5b9e]">Selected</span>}
              </label>
            )
          })}
          {!isLoading && options.length === 0 && !loadError && <p className="px-3 py-2 text-sm text-[#718096]">No ambassadors found.</p>}
          {hasMore && (
            <button type="button" onClick={loadMore} disabled={isLoadingMore} className="w-full rounded px-3 py-2 text-sm font-semibold text-[#1d5b9e] hover:bg-[#f5f8fa] disabled:opacity-60">
              {isLoadingMore ? 'Loading...' : 'Load more ambassadors'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function PreventiveOperation() {
  const { notify } = useDashboardToast()
  const [operations, setOperations] = useState([])
  const [branches, setBranches] = useState([])
  const [uploadSchedules, setUploadSchedules] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [uploadScheduleId, setUploadScheduleId] = useState('')
  const [uploadDocument, setUploadDocument] = useState(null)
  const [uploadTrainingDocument, setUploadTrainingDocument] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isLoadingUploadSchedules, setIsLoadingUploadSchedules] = useState(false)
  const [error, setError] = useState('')
  const [month, setMonth] = useState('')
  const [day, setDay] = useState('')

  useEffect(() => {
    fetchBranches()
      .then(setBranches)
      .catch((loadError) => {
        setError(loadError.message)
        notify(loadError.message)
      })
  }, [notify])

  useEffect(() => {
    fetchPreventiveOperations({ month, day })
      .then(setOperations)
      .catch((loadError) => {
        setError(loadError.message)
        notify(loadError.message)
      })
      .finally(() => setIsLoading(false))
  }, [month, day, notify])

  function openForm(operation = null) {
    setEditingId(operation?.id || null)
    setForm(operation ? {
      ambassadorIds: [String(operation.ambassadorId)],
      branchId: String(operation.branchId),
      operationDate: operation.operationDate,
      carStatus: operation.carStatus,
    } : emptyForm)
    setError('')
    setIsFormOpen(true)
  }

  async function openUploadForm() {
    setUploadSchedules([])
    setUploadScheduleId('')
    setUploadDocument(null)
    setUploadTrainingDocument(null)
    setError('')
    setIsUploadOpen(true)
    setIsLoadingUploadSchedules(true)
    try {
      const allOperations = await fetchPreventiveOperations()
      const scheduled = allOperations.filter((operation) => operation.status === 'scheduled')
      setUploadSchedules(scheduled)
      setUploadScheduleId(scheduled[0] ? String(scheduled[0].id) : '')
    } catch (loadError) {
      setError(loadError.message)
      notify(loadError.message)
    } finally {
      setIsLoadingUploadSchedules(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!editingId && form.ambassadorIds.length === 0) {
      const message = 'Select at least one ambassador for this schedule.'
      setError(message)
      notify(message)
      return
    }
    setIsSaving(true)
    try {
      const saved = editingId
        ? await updatePreventiveOperation(editingId, form)
        : await createPreventiveOperation(form)
      setOperations((current) => editingId
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...saved, ...current])
      setIsFormOpen(false)
      notify(editingId
        ? 'Preventive schedule updated successfully.'
        : `Preventive schedule created for ${saved.length} ambassador${saved.length === 1 ? '' : 's'}.`, 'success')
    } catch (saveError) {
      const message = Object.values(saveError.errors || {}).flat()[0] || saveError.message
      setError(message)
      notify(message)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleManagerUpload(event) {
    event.preventDefault()
    setError('')
    setIsUploading(true)
    try {
      const saved = await managerSubmitPreventiveOperation(uploadScheduleId, uploadDocument, uploadTrainingDocument)
      const updatedIds = new Set(saved.map((item) => item.id))
      const savedById = new Map(saved.map((item) => [item.id, item]))
      setOperations((current) => current.map((item) => savedById.get(item.id) || item))
      setUploadSchedules((current) => current.filter((item) => !updatedIds.has(item.id)))
      setIsUploadOpen(false)
      notify('Preventive documents uploaded successfully.', 'success')
    } catch (uploadError) {
      const message = Object.values(uploadError.errors || {}).flat()[0] || uploadError.message
      setError(message)
      notify(message)
    } finally {
      setIsUploading(false)
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this preventive schedule?')) return
    try {
      await deletePreventiveOperation(id)
      setOperations((current) => current.filter((item) => item.id !== id))
      notify('Preventive schedule deleted successfully.', 'success')
    } catch (deleteError) {
      setError(deleteError.message)
      notify(deleteError.message)
    }
  }

  function exportReport() {
    const header = ['Scheduled date', 'Ambassador', 'Branch', 'Car status', 'Status', 'Completed at', 'Preventive PDF', 'Training PDF']
    const rows = operations.map((item) => [
      item.operationDate,
      item.ambassadorName,
      item.branchName,
      item.carStatus === 'allowed' ? 'Allowed' : 'Not allowed',
      item.status,
      item.completedAt || '',
      item.documentName,
      item.trainingDocumentName,
    ])
    const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `preventive-schedules-${month || 'report'}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#d7e1e8] pb-5">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-[#e09f1f]">Service desk operations</p>
          <h1 className="text-2xl font-bold text-[#102d54]">Preventive Operations</h1>
          <p className="mt-1 text-sm text-[#718096]">Create ambassador-specific schedules and review submitted documents.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportReport} disabled={operations.length === 0} className="rounded-md border border-[#1d5b9e] px-3 py-2 text-sm font-bold text-[#1d5b9e] disabled:opacity-50">Export report</button>
          <button type="button" onClick={() => openForm()} className="rounded-md bg-[#102d54] px-3 py-2 text-sm font-bold text-white">Create Schedule</button>
          <button type="button" onClick={openUploadForm} className="rounded-md border border-[#1d5b9e] px-3 py-2 text-sm font-bold text-[#1d5b9e]">Upload completed documents</button>
        </div>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-bold text-[#52657d]">Month<input type="month" value={month} onChange={(event) => { setMonth(event.target.value); setDay('') }} className="mt-1 block h-10 w-full rounded-md border border-[#d6e0ea] px-3 font-normal" /></label>
        <label className="text-sm font-bold text-[#52657d]">Day<input type="date" value={day} onChange={(event) => setDay(event.target.value)} className="mt-1 block h-10 w-full rounded-md border border-[#d6e0ea] px-3 font-normal" /></label>
      </div>
      {error && <p className="mb-4 rounded-md border border-[#f2c5c2] bg-[#fff7f6] p-3 text-sm text-[#c2413b]" role="alert">{error}</p>}
      {isLoading ? (
        <p className="rounded-md border border-[#d7e1e8] bg-white p-4 text-sm text-[#718096]">Loading preventive schedules...</p>
      ) : operations.length === 0 ? (
        <p className="rounded-md border border-[#d7e1e8] bg-white p-4 text-sm text-[#718096]">No preventive schedules found for this filter.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-[#d7e1e8] bg-white">
          <table className="w-full min-w-[76rem] text-left text-sm">
            <thead className="border-b border-[#d7e1e8] bg-[#f5f8fa] text-xs uppercase text-[#52657d]">
              <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Ambassador</th><th className="px-4 py-3">Branch</th><th className="px-4 py-3">Car</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Completed</th><th className="px-4 py-3">Preventive PDF</th><th className="px-4 py-3">Training PDF</th><th className="px-4 py-3">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f5]">
              {operations.map((operation) => (
                <tr key={operation.id}>
                  <td className="px-4 py-3">{operation.operationDate}</td>
                  <td className="px-4 py-3">{operation.ambassadorName}</td>
                  <td className="px-4 py-3">{operation.branchName}</td>
                  <td className="px-4 py-3">{operation.carStatus === 'allowed' ? 'Allowed' : 'Not allowed'}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${operation.status === 'completed' ? 'bg-[#e6f5ed] text-[#176b49]' : 'bg-[#fff4d6] text-[#815b00]'}`}>{operation.status === 'completed' ? 'Completed' : 'Scheduled'}</span></td>
                  <td className="px-4 py-3">{operation.completedAt ? new Date(operation.completedAt).toLocaleString() : '—'}</td>
                  <td className="px-4 py-3">{operation.documentName ? <a href={preventiveDocumentUrl(operation.id)} target="_blank" rel="noreferrer" className="font-semibold text-[#1d5b9e] hover:underline">{operation.documentName}</a> : <span className="text-[#718096]">Not submitted</span>}</td>
                  <td className="px-4 py-3">{operation.trainingDocumentName ? <a href={preventiveTrainingDocumentUrl(operation.id)} target="_blank" rel="noreferrer" className="font-semibold text-[#1d5b9e] hover:underline">{operation.trainingDocumentName}</a> : <span className="text-[#718096]">Not submitted</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3"><button type="button" onClick={() => openForm(operation)} className="mr-3 font-bold text-[#1d5b9e]">Edit</button><button type="button" onClick={() => handleDelete(operation.id)} className="font-bold text-[#c2413b]">Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102d54]/40 p-4">
          <form onSubmit={handleSubmit} className="w-full max-w-xl rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-5 flex items-start justify-between">
              <div><h2 className="text-lg font-bold text-[#102d54]">{editingId ? 'Edit preventive schedule' : 'Create preventive schedule'}</h2><p className="mt-1 text-sm text-[#718096]">{editingId ? 'Update this ambassador’s schedule.' : 'Select one or more ambassadors. Each will see only their own schedule.'}</p></div>
              <button type="button" onClick={() => setIsFormOpen(false)} className="text-2xl text-[#718096]" aria-label="Close">×</button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-[#52657d]">
                {editingId ? 'Ambassador' : 'Ambassadors'}
                <AmbassadorMultiSelect
                  key={editingId || 'new'}
                  selectedIds={form.ambassadorIds}
                  initialSelectedAmbassadors={editingId ? [{
                    id: form.ambassadorIds[0],
                    name: operations.find((operation) => operation.id === editingId)?.ambassadorName,
                  }] : []}
                  singleSelect={Boolean(editingId)}
                  onChange={(ambassadorIds) => setForm({ ...form, ambassadorIds })}
                />
                {!editingId && form.ambassadorIds.length === 0 && <span className="mt-1 block font-normal text-[#c2413b]">Select at least one ambassador.</span>}
              </label>
              <label className="text-xs font-bold text-[#52657d]">Branch<select value={form.branchId} onChange={(event) => setForm({ ...form, branchId: event.target.value })} required className="mt-1 min-h-10 w-full rounded-md border border-[#dce4ee] px-3 text-sm font-normal"><option value="">Choose branch</option>{branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.branchName}</option>)}</select></label>
              <label className="text-xs font-bold text-[#52657d]">Scheduled date<input type="date" value={form.operationDate} onChange={(event) => setForm({ ...form, operationDate: event.target.value })} required className="mt-1 min-h-10 w-full rounded-md border border-[#dce4ee] px-3 text-sm font-normal" /></label>
              <label className="text-xs font-bold text-[#52657d]">Car status<select value={form.carStatus} onChange={(event) => setForm({ ...form, carStatus: event.target.value })} required className="mt-1 min-h-10 w-full rounded-md border border-[#dce4ee] px-3 text-sm font-normal"><option value="allowed">Allowed</option><option value="not_allowed">Not allowed</option></select></label>
            </div>
            <div className="mt-6 flex gap-3"><button type="submit" disabled={isSaving} className="rounded-md bg-[#102d54] px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{isSaving ? 'Saving...' : editingId ? 'Save changes' : 'Create Schedule'}</button><button type="button" onClick={() => setIsFormOpen(false)} className="rounded-md border border-[#dce4ee] px-4 py-2 text-sm font-bold text-[#52657d]">Cancel</button></div>
          </form>
        </div>
      )}

      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102d54]/40 p-4">
          <form onSubmit={handleManagerUpload} className="w-full max-w-xl rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-5 flex items-start justify-between">
              <div><h2 className="text-lg font-bold text-[#102d54]">Upload completed preventive documents</h2><p className="mt-1 text-sm text-[#718096]">Use this separate form when the ambassador cannot upload the completed work.</p></div>
              <button type="button" onClick={() => setIsUploadOpen(false)} className="text-2xl text-[#718096]" aria-label="Close">×</button>
            </div>
            <div className="grid gap-4">
              <label className="text-xs font-bold text-[#52657d]">Scheduled operation<select value={uploadScheduleId} onChange={(event) => setUploadScheduleId(event.target.value)} required className="mt-1 min-h-10 w-full rounded-md border border-[#dce4ee] px-3 text-sm font-normal"><option value="">Choose ambassador, branch and date</option>{uploadSchedules.map((operation) => <option key={operation.id} value={operation.id}>{operation.ambassadorName} — {operation.branchName} — {operation.operationDate}</option>)}</select></label>
              <label className="text-xs font-bold text-[#52657d]">Scanned preventive PDF<input type="file" accept=".pdf,application/pdf" required onChange={(event) => setUploadDocument(event.target.files?.[0] || null)} className="mt-1 block w-full text-sm font-normal" /></label>
              <label className="text-xs font-bold text-[#52657d]">Training PDF<input type="file" accept=".pdf,application/pdf" required onChange={(event) => setUploadTrainingDocument(event.target.files?.[0] || null)} className="mt-1 block w-full text-sm font-normal" /></label>
              {!isLoadingUploadSchedules && uploadSchedules.length === 0 && <p className="text-sm text-[#718096]">There are no scheduled operations available for upload.</p>}
            </div>
            <div className="mt-6 flex gap-3"><button type="submit" disabled={isUploading || isLoadingUploadSchedules || !uploadScheduleId} className="rounded-md bg-[#102d54] px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{isUploading ? 'Uploading...' : 'Upload documents'}</button><button type="button" onClick={() => setIsUploadOpen(false)} className="rounded-md border border-[#dce4ee] px-4 py-2 text-sm font-bold text-[#52657d]">Cancel</button></div>
          </form>
        </div>
      )}
    </main>
  )
}

export default PreventiveOperation
