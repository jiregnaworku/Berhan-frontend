function fromApiOperation(operation) {
  return {
    id: operation.id,
    ambassadorId: operation.ambassador_id,
    ambassadorName: operation.ambassador?.name || `${operation.ambassador?.first_name || ''} ${operation.ambassador?.last_name || ''}`.trim() || operation.ambassador?.username || 'Unknown',
    submittedByName: operation.submitted_by?.name || `${operation.submitted_by?.first_name || ''} ${operation.submitted_by?.last_name || ''}`.trim() || operation.submitted_by?.username || '',
    scheduleGroupId: operation.schedule_group_id || null,
    branchId: operation.branch_id,
    branchName: operation.branch?.branch_name || 'Unknown',
    operationDate: operation.operation_date ? operation.operation_date.slice(0, 10) : '',
    carStatus: operation.car_status || 'allowed',
    status: operation.status || (operation.document_name ? 'completed' : 'scheduled'),
    completedAt: operation.completed_at || null,
    documentName: operation.document_name || '',
    trainingDocumentName: operation.training_document_name || '',
  }
}

async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, { ...options, headers: { Accept: 'application/json', ...options.headers }, credentials: 'include' })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const error = new Error(body.message || (response.status === 413 ? 'The scanned document is too large for the server.' : 'The preventive operations request failed.'))
    error.errors = body.errors || {}
    error.status = response.status
    throw error
  }
  return response.status === 204 ? null : response.json()
}

export async function fetchPreventiveOperations(filters = {}) {
  const params = new URLSearchParams()
  if (filters.month) params.set('month', filters.month)
  if (filters.day) params.set('day', filters.day)
  const { preventiveOperations } = await request(`/preventive-operations${params.toString() ? `?${params}` : ''}`)
  return preventiveOperations.map(fromApiOperation)
}

function formDataFor(operation, useMultipleAmbassadors = false) {
  const data = new FormData()
  if (useMultipleAmbassadors) {
    operation.ambassadorIds.forEach((ambassadorId) => data.append('ambassador_ids[]', ambassadorId))
  } else {
    data.append('ambassador_id', operation.ambassadorId || operation.ambassadorIds[0])
  }
  data.append('branch_id', operation.branchId)
  data.append('operation_date', operation.operationDate)
  data.append('car_status', operation.carStatus)
  return data
}

export async function createPreventiveOperation(operation) {
  const { preventiveOperations } = await request('/preventive-operations', {
    method: 'POST',
    body: formDataFor(operation, true),
  })
  return preventiveOperations.map(fromApiOperation)
}

export async function updatePreventiveOperation(id, operation) {
  const data = formDataFor(operation)
  data.append('_method', 'PUT')
  const { preventiveOperation } = await request(`/preventive-operations/${id}`, { method: 'POST', body: data })
  return fromApiOperation(preventiveOperation)
}

export async function managerSubmitPreventiveOperation(id, document, trainingDocument) {
  const data = new FormData()
  data.append('document', document)
  data.append('training_document', trainingDocument)
  const { preventiveOperations } = await request(`/preventive-operations/${id}/manager-submit`, { method: 'POST', body: data })
  return preventiveOperations.map(fromApiOperation)
}

export async function submitPreventiveOperation(id, document, trainingDocument) {
  const data = new FormData()
  data.append('document', document)
  data.append('training_document', trainingDocument)
  const { preventiveOperation } = await request(`/preventive-operations/${id}/submit`, { method: 'POST', body: data })
  return fromApiOperation(preventiveOperation)
}

export async function deletePreventiveOperation(id) {
  await request(`/preventive-operations/${id}`, { method: 'DELETE' })
}

export function preventiveDocumentUrl(id) {
  return `/api/preventive-operations/${id}/download`
}

export function preventiveTrainingDocumentUrl(id) {
  return `/api/preventive-operations/${id}/download?type=training`
}
