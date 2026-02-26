/**
 * Form field config for Upload Data – derived from admission validation rules.
 * Used for form rendering and Excel column mapping.
 */

export const UPLOAD_FORM_FIELDS = [
  {
    id: 'fullName',
    label: 'Full Name',
    rule: 'Cannot be blank. Min 2 characters. No numbers.',
    type: 'text',
    placeholder: 'e.g. John Doe',
  },
  {
    id: 'email',
    label: 'Email',
    rule: 'Valid email format. Must be unique.',
    type: 'email',
    placeholder: 'email@example.com',
  },
  {
    id: 'phone',
    label: 'Phone',
    rule: '10-digit Indian mobile (starts with 6/7/8/9).',
    type: 'tel',
    placeholder: '9876543210',
  },
  {
    id: 'dateOfBirth',
    label: 'Date of Birth',
    rule: 'Candidate must be ≥ 18 and ≤ 35 on program start date.',
    type: 'date',
  },
  {
    id: 'highestQualification',
    label: 'Highest Qualification',
    rule: 'One of: B.Tech, B.E., B.Sc, BCA, M.Tech, M.Sc, MCA, MBA.',
    type: 'select',
    options: ['B.Tech', 'B.E.', 'B.Sc', 'BCA', 'M.Tech', 'M.Sc', 'MCA', 'MBA'],
  },
  {
    id: 'graduationYear',
    label: 'Graduation Year',
    rule: 'Between 2015 and 2025 (inclusive).',
    type: 'number',
    min: 2015,
    max: 2025,
    placeholder: '2022',
  },
  {
    id: 'percentageOrCgpa',
    label: 'Percentage / CGPA',
    rule: 'Percentage ≥ 60% or CGPA (10-point) ≥ 6.0.',
    type: 'text',
    placeholder: 'e.g. 65 or 7.5',
  },
  {
    id: 'screeningTestScore',
    label: 'Screening Test Score',
    rule: 'Must be ≥ 40 out of 100.',
    type: 'number',
    min: 0,
    max: 100,
    placeholder: '75',
  },
  {
    id: 'interviewStatus',
    label: 'Interview Status',
    rule: 'Cleared, Waitlisted, or Rejected. Rejected blocks submission.',
    type: 'select',
    options: ['Cleared', 'Waitlisted', 'Rejected'],
  },
  {
    id: 'aadhaarNumber',
    label: 'Aadhaar Number',
    rule: 'Exactly 12 digits. No alphabets.',
    type: 'text',
    placeholder: '123456789012',
    maxLength: 12,
  },
  {
    id: 'offerLetterSent',
    label: 'Offer Letter Sent',
    rule: 'Yes only if Interview Status is Cleared or Waitlisted.',
    type: 'select',
    options: ['Yes', 'No'],
  },
]

/** Default empty form values (all fields from config) */
export function getEmptyFormValues() {
  return UPLOAD_FORM_FIELDS.reduce((acc, f) => {
    acc[f.id] = ''
    return acc
  }, {})
}

/** Excel column header to field id mapping */
export const EXCEL_HEADER_TO_FIELD = UPLOAD_FORM_FIELDS.reduce((acc, f) => {
  acc[f.label] = f.id
  return acc
}, {})
