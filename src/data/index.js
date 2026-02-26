/**
 * Admission validation rules – from project spec (Week 1).
 * Use this for building validation logic; in production these would come from the institution.
 */

import rules from './admissionValidationRules.json'

export const admissionValidationRules = rules

/** Field names for quick lookup */
export const VALIDATION_FIELDS = Object.fromEntries(
  rules.map((r) => [r.field.replace(/\s*\/\s*|\s+/g, '_').toLowerCase(), r.field])
)

export default admissionValidationRules
