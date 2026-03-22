/**
 * Admission form validation – implements rules from validation spec.
 * Each field has ruleType: Strict (must pass) or Soft (warning, exception allowed).
 * options.fields: array of field configs (from FieldsConfig); required.
 */

// Program start date for age calculation (candidate must be 18–35 on this date)
const PROGRAM_START_DATE = new Date('2025-09-01')

function parseDate(str) {
  if (!str || typeof str !== 'string') return null
  const d = new Date(str.trim())
  return isNaN(d.getTime()) ? null : d
}

function ageOnDate(birthDate, onDate) {
  const b = parseDate(birthDate)
  if (!b) return null
  const o = onDate instanceof Date ? onDate : new Date(onDate)
  let age = o.getFullYear() - b.getFullYear()
  const m = o.getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && o.getDate() < b.getDate())) age--
  return age
}

/**
 * Validate a single value using field.validation config (from config or developer overrides).
 * Returns error message string or null. Used when field has validation object so edits in Developers Area apply.
 */
function validateFromConfig(value, field, formValues, existingEmails = []) {
  const v = (value ?? '').trim()
  const config = field?.validation
  if (!config || typeof config !== 'object') return null

  if (config.required && v.length === 0) return 'Cannot be blank.'
  if (v.length === 0 && !config.required) return null

  if (config.minLength != null && v.length < config.minLength) return `Min ${config.minLength} characters required.`
  if (config.maxLength != null && v.length > config.maxLength) return `Max ${config.maxLength} characters.`
  if (config.noNumbers && /\d/.test(v)) return 'No numbers allowed.'

  if (config.format === 'email') {
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRe.test(v)) return 'Valid email format required.'
    if (config.unique && existingEmails.includes(v.toLowerCase())) return 'Email must be unique.'
  }

  if (config.digits != null) {
    const digits = String(v).replace(/\s/g, '')
    if (!new RegExp(`^\\d{${config.digits}}$`).test(digits)) return config.digits === 10 ? 'Must be 10 digits.' : `Exactly ${config.digits} digits. No alphabets.`
    if (config.startsWith && Array.isArray(config.startsWith)) {
      const first = digits[0]
      if (!config.startsWith.includes(first)) return 'Must start with 6, 7, 8 or 9.'
    }
  }

  if (config.oneOf && Array.isArray(config.oneOf)) {
    const match = config.oneOf.find((a) => String(a).trim().toLowerCase() === v.toLowerCase())
    if (!match) return `Must be one of: ${config.oneOf.join(', ')}.`
  }

  if (config.min != null || config.max != null) {
    const n = config.digits != null ? parseInt(v, 10) : parseFloat(v)
    if (Number.isNaN(n)) return 'Must be a number.'
    if (config.min != null && n < config.min) return `Must be ≥ ${config.min}.`
    if (config.max != null && n > config.max) return `Must be ≤ ${config.max}.`
  }

  if (config.ageMin != null || config.ageMax != null) {
    const onDate = config.programStartDate ? new Date(config.programStartDate) : PROGRAM_START_DATE
    const age = ageOnDate(v, onDate)
    if (age == null) return 'Invalid date.'
    if (config.ageMin != null && age < config.ageMin) return `Candidate must be ≥ ${config.ageMin} on program start date.`
    if (config.ageMax != null && age > config.ageMax) return `Candidate must be ≤ ${config.ageMax} on program start date.`
  }

  if (config.percentageMin != null || config.cgpaMin != null) {
    const n = parseFloat(v)
    if (Number.isNaN(n)) return 'Must be a number (e.g. 65 or 7.5).'
    const scale = config.cgpaScale ?? 10
    if (n <= scale) {
      if (config.cgpaMin != null && n < config.cgpaMin) return `CGPA must be ≥ ${config.cgpaMin} on ${scale}-point scale.`
    } else {
      if (config.percentageMin != null && n < config.percentageMin) return `Percentage must be ≥ ${config.percentageMin}%.`
    }
  }

  if (config.yesRequiresInterviewClearedOrWaitlisted && field.id === 'offerLetterSent') {
    const vLower = v.toLowerCase()
    if (vLower === 'yes') {
      const status = (formValues?.interviewStatus ?? '').trim().toLowerCase()
      if (status !== 'cleared' && status !== 'waitlisted') {
        return 'Offer Letter can be Yes only if Interview Status is Cleared or Waitlisted.'
      }
    }
  }

  return null
}

const VALIDATORS = {
  fullName(value) {
    const v = (value ?? '').trim()
    if (v.length === 0) return 'Cannot be blank.'
    if (v.length < 2) return 'Min 2 characters required.'
    if (/\d/.test(v)) return 'No numbers allowed.'
    return null
  },
  email(value, _formValues, existingEmails = []) {
    const v = (value ?? '').trim()
    if (v.length === 0) return 'Cannot be blank.'
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRe.test(v)) return 'Valid email format required.'
    if (existingEmails.includes(v.toLowerCase())) return 'Email must be unique.'
    return null
  },
  phone(value) {
    const v = (value ?? '').trim().replace(/\s/g, '')
    if (v.length === 0) return 'Cannot be blank.'
    if (!/^\d{10}$/.test(v)) return 'Must be 10 digits.'
    const first = v[0]
    if (!['6', '7', '8', '9'].includes(first)) return 'Must start with 6, 7, 8 or 9.'
    return null
  },
  dateOfBirth(value) {
    const v = (value ?? '').trim()
    if (v.length === 0) return null // optional for soft; can still show warning if filled wrong
    const age = ageOnDate(v, PROGRAM_START_DATE)
    if (age == null) return 'Invalid date.'
    if (age < 18) return 'Candidate must be ≥ 18 on program start date.'
    if (age > 35) return 'Candidate must be ≤ 35 on program start date.'
    return null
  },
  highestQualification(value) {
    const allowed = ['B.Tech', 'B.E.', 'B.Sc', 'BCA', 'M.Tech', 'M.Sc', 'MCA', 'MBA']
    const v = (value ?? '').trim()
    if (v.length === 0) return 'Must select one.'
    const match = allowed.find((a) => a.toLowerCase() === v.toLowerCase())
    if (!match) return `Must be one of: ${allowed.join(', ')}.`
    return null
  },
  graduationYear(value) {
    const v = (value ?? '').trim()
    if (v.length === 0) return null
    const n = parseInt(v, 10)
    if (Number.isNaN(n)) return 'Must be a year.'
    if (n < 2015 || n > 2025) return 'Must be between 2015 and 2025 (inclusive).'
    return null
  },
  percentageOrCgpa(value) {
    const v = (value ?? '').trim()
    if (v.length === 0) return null
    const n = parseFloat(v)
    if (Number.isNaN(n)) return 'Must be a number (e.g. 65 or 7.5).'
    if (n <= 10) {
      if (n < 6) return 'CGPA must be ≥ 6.0 on 10-point scale.'
    } else {
      if (n < 60) return 'Percentage must be ≥ 60%.'
    }
    return null
  },
  screeningTestScore(value) {
    const v = (value ?? '').trim()
    if (v.length === 0) return null
    const n = parseInt(v, 10)
    if (Number.isNaN(n)) return 'Must be a number.'
    if (n < 40 || n > 100) return 'Must be ≥ 40 out of 100.'
    return null
  },
  interviewStatus(value) {
    const allowed = ['Cleared', 'Waitlisted', 'Rejected']
    const v = (value ?? '').trim()
    if (v.length === 0) return 'Must select one.'
    const match = allowed.find((a) => a.toLowerCase() === v.toLowerCase())
    if (!match) return `Must be one of: ${allowed.join(', ')}.`
    return null
  },
  aadhaarNumber(value) {
    const v = (value ?? '').trim()
    if (v.length === 0) return 'Cannot be blank.'
    if (!/^\d{12}$/.test(v)) return 'Exactly 12 digits. No alphabets.'
    return null
  },
  offerLetterSent(value, formValues) {
    const v = (value ?? '').trim()
    if (v.length === 0) return 'Must select Yes or No.'
    const vLower = v.toLowerCase()
    if (vLower !== 'yes' && vLower !== 'no') return 'Must be Yes or No.'
    if (vLower === 'yes') {
      const status = (formValues?.interviewStatus ?? '').trim().toLowerCase()
      if (status !== 'cleared' && status !== 'waitlisted') {
        return 'Offer Letter can be Yes only if Interview Status is Cleared or Waitlisted.'
      }
    }
    return null
  },
}

/**
 * Validate form values. Returns { strictErrors, softErrors } (field id -> message).
 * Soft fields are skipped unless options.runSoftValidators is true (e.g. for Excel: run all rules, any failure → pending).
 * options.visibleFields: only validate fields where visibleFields[id] !== false.
 * options.fields: array of field configs (required).
 * options.runSoftValidators: if true, run validators for Soft fields too and add to softErrors.
 */
export function validateForm(formValues, existingRecords = [], _exceptionToggles = {}, options = {}) {
  const fields = options?.fields ?? []
  const runSoftValidators = options?.runSoftValidators === true

  if (!Array.isArray(fields) || fields.length === 0) {
    return { strictErrors: {}, softErrors: {} }
  }

  const existingEmails = (existingRecords || [])
    .map((r) => (r.email || '').trim().toLowerCase())
    .filter(Boolean)

  const strictErrors = {}
  const softErrors = {}

  const interviewStatus = (formValues?.interviewStatus ?? '').trim()
  if (interviewStatus.toLowerCase() === 'rejected') {
    strictErrors.interviewStatus = 'Submission blocked when Interview Status is Rejected.'
  }

  const visibleFields = options?.visibleFields ?? {}
  fields.forEach((field) => {
    if (visibleFields[field.id] === false) return
    if (field.ruleType === 'System') return
    if (field.ruleType === 'Soft' && !runSoftValidators) return
    const value = formValues?.[field.id]
    const hasConfig = field.validation && typeof field.validation === 'object' && Object.keys(field.validation).length > 0
    let message = null
    if (hasConfig) {
      message = validateFromConfig(value, field, formValues, existingEmails)
    } else {
      const fn = VALIDATORS[field.id]
      if (!fn) {
        if (field.ruleType === 'Strict') {
          const v = (value ?? '').trim()
          if (!v) strictErrors[field.id] = 'Cannot be blank.'
        }
        return
      }
      message = fn(value, formValues, existingEmails)
    }
    if (!message) return
    if (field.ruleType === 'Strict') {
      strictErrors[field.id] = message
    } else {
      softErrors[field.id] = message
    }
  })

  return { strictErrors, softErrors }
}
