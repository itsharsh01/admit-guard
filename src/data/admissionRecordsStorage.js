/**
 * Admission records – stored in app store (persisted as JSON in localStorage).
 * All manipulation (add, approve) is done on this data.
 * fieldIds: array of field ids (from getAllFieldIds(fields)); required.
 */

import { getAllFieldIds } from './uploadFormFields'

export const ADMISSION_RECORDS_KEY = 'admissionRecords'

/** Generate a unique id for a new record */
function generateId() {
  return `rec_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

/**
 * Build a record from form values. Adds id, status, createdAt.
 * exceptionComments: optional { [softFieldId]: string } for rationale when exception was used.
 * status: optional 'approved' | 'pending' | 'rejected' (default 'pending').
 * @param {Record<string, string>} formValues - form field values
 * @param {{ exceptionComments?: Record<string, string>, status?: string }} [options]
 * @param {string[]} fieldIds - from getAllFieldIds(fields)
 */
export function createRecord(formValues, options = {}, fieldIds = []) {
  const ids = Array.isArray(fieldIds) && fieldIds.length > 0 ? fieldIds : getAllFieldIds([])
  const payload = {}
  ids.forEach((id) => {
    payload[id] = formValues[id] != null ? String(formValues[id]).trim() : ''
  })
  const allowedStatuses = ['approved', 'pending', 'rejected']
  const status = allowedStatuses.includes(options.status) ? options.status : 'pending'
  const record = {
    id: generateId(),
    ...payload,
    status,
    createdAt: new Date().toISOString(),
  }
  if (options.exceptionComments && Object.keys(options.exceptionComments).length > 0) {
    record.exceptionComments = options.exceptionComments
  }
  return record
}
