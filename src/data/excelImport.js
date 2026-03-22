/**
 * Excel import: headers must only be fields defined in config (public/admissionFieldsConfig.json).
 * Template and upload use the same field set. Every value is validated per field rules.
 * Row passes all validations → 'approved'; any failure → 'pending'. Interview Status Rejected → 'rejected'.
 */

import { getAllFieldIds } from './uploadFormFields'
import { createRecord } from './admissionRecordsStorage'
import { validateForm } from './admissionFormValidation'

function buildLabelToIdMap(fields) {
  if (!Array.isArray(fields)) return new Map()
  return new Map(fields.map((f) => [f.label.trim().toLowerCase(), f.id]))
}

/** Allowed header labels (lowercase) from config */
function getAllowedHeaderLabels(fields) {
  if (!Array.isArray(fields)) return new Set()
  return new Set(fields.map((f) => (f.label || '').trim().toLowerCase()).filter(Boolean))
}

/**
 * Validate that every non-empty header is one of the config field labels.
 * Returns { valid: true } or { valid: false, unexpectedColumns: string[] }.
 */
export function validateExcelHeaders(headerRow, fields = []) {
  const allowed = getAllowedHeaderLabels(fields)
  const unexpected = []
  if (!Array.isArray(headerRow)) return { valid: true }
  headerRow.forEach((cell) => {
    const raw = (cell != null ? String(cell).trim() : '') || ''
    if (!raw) return
    if (!allowed.has(raw.toLowerCase())) unexpected.push(raw)
  })
  return unexpected.length === 0 ? { valid: true } : { valid: false, unexpectedColumns: unexpected }
}

/**
 * Build column index -> field id map from Excel header row.
 * Only includes columns whose header matches a config field label.
 * @param {any[]} headerRow
 * @param {object[]} fields - field configs (from config)
 */
export function matchHeaders(headerRow, fields = []) {
  const labelLower = buildLabelToIdMap(fields)
  const colToFieldId = {}
  const matchedLabels = []
  if (!Array.isArray(headerRow)) return { colToFieldId, matchedLabels }
  headerRow.forEach((cell, colIndex) => {
    const key = (cell != null ? String(cell).trim() : '').toLowerCase()
    if (!key) return
    const fieldId = labelLower.get(key)
    if (fieldId) {
      colToFieldId[colIndex] = fieldId
      matchedLabels.push(key)
    }
  })
  return { colToFieldId, matchedLabels }
}

/** Normalize cell value for validation: avoid scientific notation for integers, trim strings */
function normalizeCellValue(raw) {
  if (raw == null || raw === '') return ''
  if (typeof raw === 'number') {
    if (Number.isInteger(raw)) return String(raw)
    return String(raw).trim()
  }
  return String(raw).trim()
}

function rowToFormValues(row, colToFieldId, fieldIds) {
  const formValues = {}
  fieldIds.forEach((id) => {
    formValues[id] = ''
  })
  Object.entries(colToFieldId).forEach(([colStr, fieldId]) => {
    const col = parseInt(colStr, 10)
    const raw = row[col]
    formValues[fieldId] = normalizeCellValue(raw)
  })
  return formValues
}

/**
 * Parse sheet rows. Headers must only be fields from config; every value is validated per field rules.
 * If all validations pass for a row → status 'approved'; if any single value fails → status 'pending'.
 * Interview Status Rejected → status 'rejected'. Duplicate emails (vs existing or within file) are skipped.
 *
 * @param {any[][]} rows - sheet_to_json(..., { header: 1 })
 * @param {object[]} [fields] - field configs (from public/admissionFieldsConfig or FieldsConfig)
 * @param {object[]} [existingRecords] - already-saved records (for email uniqueness and duplicate skip)
 */
export function parseExcelRowsToRecords(rows, fields = [], existingRecords = []) {
  const fieldIds = getAllFieldIds(fields)
  if (!Array.isArray(rows) || rows.length < 2) {
    return { success: false, records: [], error: 'Excel must have a header row and at least one data row.', addedCount: 0, skippedDuplicates: 0 }
  }
  const headerRow = rows[0].map((c) => (c != null ? String(c).trim() : ''))
  const headerCheck = validateExcelHeaders(headerRow, fields)
  if (!headerCheck.valid) {
    const expected = (fields || []).map((f) => f.label)
    const expectedStr = expected.length ? expected.join(', ') : 'Fields from admission config.'
    return {
      success: false,
      records: [],
      error: `Invalid headers: "${(headerCheck.unexpectedColumns || []).join('", "')}". Only these columns are allowed (case-insensitive): ${expectedStr}`,
      addedCount: 0,
      skippedDuplicates: 0,
    }
  }
  const { colToFieldId } = matchHeaders(headerRow, fields)
  if (Object.keys(colToFieldId).length === 0) {
    const allLabels = (fields || []).map((f) => f.label)
    const expected = allLabels.length ? allLabels.join(', ') : 'At least one column must match a field label.'
    return {
      success: false,
      records: [],
      error: `No headers matched. Expected (case-insensitive): ${expected}`,
      addedCount: 0,
      skippedDuplicates: 0,
    }
  }
  const records = []
  const existing = Array.isArray(existingRecords) ? existingRecords : []
  const existingEmails = new Set(existing.map((r) => (r.email || '').trim().toLowerCase()).filter(Boolean))
  let skippedDuplicates = 0
  const canValidate = Array.isArray(fields) && fields.length > 0
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]
    if (!Array.isArray(row)) continue
    const formValues = rowToFormValues(row, colToFieldId, fieldIds)
    const emailKey = (formValues.email || '').trim().toLowerCase()
    if (emailKey && existingEmails.has(emailKey)) {
      skippedDuplicates += 1
      continue
    }
    const interviewStatusLower = (formValues.interviewStatus || '').trim().toLowerCase()
    let status = 'pending'
    if (interviewStatusLower === 'rejected') {
      status = 'rejected'
    } else if (canValidate) {
      const existingForValidation = [...existing, ...records]
      const { strictErrors, softErrors } = validateForm(formValues, existingForValidation, {}, {
        visibleFields: {},
        fields,
        runSoftValidators: true,
      })
      const hasStrictErrors = Object.keys(strictErrors).some((k) => strictErrors[k])
      const hasSoftErrors = Object.keys(softErrors).some((k) => softErrors[k])
      if (!hasStrictErrors && !hasSoftErrors) status = 'approved'
    }
    const record = createRecord(formValues, { status }, fieldIds)
    records.push(record)
    if (emailKey) existingEmails.add(emailKey)
  }
  return { success: true, records, addedCount: records.length, skippedDuplicates }
}
