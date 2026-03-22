/**
 * Form field helpers – pure functions that take a fields array.
 * Fields config is loaded at runtime (see FieldsConfigContext) and passed in by callers.
 */

/** Soft field ids (for exception toggles/comments) */
export function getSoftFieldIds(fields) {
  if (!Array.isArray(fields)) return []
  return fields.filter((f) => f.ruleType === 'Soft').map((f) => f.id)
}

/** All field ids (for record shape, empty form) */
export function getAllFieldIds(fields) {
  if (!Array.isArray(fields)) return []
  return fields.map((f) => f.id)
}

/** Fields to show in form / Excel import (visibility from store). visibleFields: { [fieldId]: boolean } */
export function getFormFieldsForInput(fields, visibleFields = {}) {
  if (!Array.isArray(fields)) return []
  return fields.filter((f) => visibleFields[f.id] !== false)
}

/** Default empty form values (all fields from config) */
export function getEmptyFormValues(fields) {
  return getAllFieldIds(fields || []).reduce((acc, id) => {
    acc[id] = ''
    return acc
  }, {})
}

/** Excel column header to field id mapping (for template). Pass fields array. */
export function getExcelHeaderToField(fields) {
  if (!Array.isArray(fields)) return {}
  return fields.reduce((acc, f) => {
    acc[f.label] = f.id
    return acc
  }, {})
}
