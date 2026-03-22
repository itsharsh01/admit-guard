import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { PageLayout } from '../../layouts'
import { Card, Button } from '../../components'
import { useAppStore } from '../../store'
import { useFieldsConfig } from '../../contexts/FieldsConfigContext'
import { validateForm } from '../../data/admissionFormValidation'
import {
  ADMISSION_RECORDS_KEY,
  createRecord,
} from '../../data/admissionRecordsStorage'
import { parseExcelRowsToRecords } from '../../data/excelImport'
import './UploadDataView.css'

export default function UploadDataView() {
  const navigate = useNavigate()
  const store = useAppStore()
  const {
    fields,
    getEmptyFormValues,
    getSoftFieldIds,
    getFormFieldsForInput,
    getAllFieldIds,
  } = useFieldsConfig()
  const visibleFields = store.get('visibleFields') || {}
  const formFields = getFormFieldsForInput(visibleFields)
  // Template and Excel headers use all fields from config (public/admissionFieldsConfig.json)
  const excelHeaders = fields.map((f) => f.label)
  const [formValues, setFormValues] = useState(getEmptyFormValues())
  const initialExceptionToggles = () =>
    getSoftFieldIds().reduce((acc, id) => ({ ...acc, [id]: false }), {})
  const initialExceptionComments = () =>
    getSoftFieldIds().reduce((acc, id) => ({ ...acc, [id]: '' }), {})
  const [saveMessage, setSaveMessage] = useState('')
  const [errors, setErrors] = useState({ strictErrors: {}, softErrors: {} })
  const [exceptionToggles, setExceptionToggles] = useState(initialExceptionToggles())
  const [exceptionComments, setExceptionComments] = useState(initialExceptionComments())
  const [successPopup, setSuccessPopup] = useState(null)
  const fileInputRef = useRef(null)

  const handleChange = (fieldId, value) => {
    setFormValues((prev) => ({ ...prev, [fieldId]: String(value ?? '') }))
    setErrors((prev) => ({
      strictErrors: { ...prev.strictErrors, [fieldId]: undefined },
      softErrors: { ...prev.softErrors, [fieldId]: undefined },
    }))
  }

  const setExceptionToggle = (fieldId, on) => {
    setExceptionToggles((prev) => ({ ...prev, [fieldId]: on }))
    setErrors((prev) => ({ ...prev, softErrors: { ...prev.softErrors, [fieldId]: undefined } }))
  }

  const setExceptionComment = (fieldId, text) => {
    setExceptionComments((prev) => ({ ...prev, [fieldId]: String(text ?? '') }))
  }

  const handleUploadExcel = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1 })
        const existingRecords = Array.isArray(store.get(ADMISSION_RECORDS_KEY))
          ? store.get(ADMISSION_RECORDS_KEY)
          : []
        const result = parseExcelRowsToRecords(rows, fields, existingRecords)
        if (!result.success) {
          setSaveMessage(result.error || 'Upload failed.')
          setTimeout(() => setSaveMessage(''), 5000)
          e.target.value = ''
          return
        }
        store.set(ADMISSION_RECORDS_KEY, [...existingRecords, ...result.records])
        setSuccessPopup({ type: 'excel', addedCount: result.addedCount, skippedDuplicates: result.skippedDuplicates ?? 0 })
      } catch (err) {
        console.error('Excel parse error', err)
        setSaveMessage('Failed to read Excel file.')
        setTimeout(() => setSaveMessage(''), 4000)
      }
      e.target.value = ''
    }
    reader.readAsArrayBuffer(file)
  }

  const handleDownloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([excelHeaders])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Template')
    XLSX.writeFile(wb, 'admission-data-template.xlsx')
  }

  const handleSave = (e) => {
    e.preventDefault()
    const records = Array.isArray(store.get(ADMISSION_RECORDS_KEY))
      ? store.get(ADMISSION_RECORDS_KEY)
      : []
    const { strictErrors, softErrors } = validateForm(
      formValues,
      records,
      exceptionToggles,
      { visibleFields, fields }
    )
    setErrors({ strictErrors, softErrors })

    const hasStrictErrors = Object.keys(strictErrors).some(
      (k) => strictErrors[k]
    )
    if (hasStrictErrors) {
      setSaveMessage('Fix all Strict errors below before saving.')
      setTimeout(() => setSaveMessage(''), 8000)
      return
    }

    const exceptionCommentsToSave = {}
    getSoftFieldIds().forEach((id) => {
      if (exceptionToggles[id]) {
        const comment = (exceptionComments[id] || '').trim()
        exceptionCommentsToSave[id] = comment || '(Exception allowed)'
      }
    })

    const record = createRecord(
      formValues,
      { exceptionComments: exceptionCommentsToSave, status: 'approved' },
      getAllFieldIds()
    )
    store.set(ADMISSION_RECORDS_KEY, [...records, record])
    setFormValues(getEmptyFormValues())
    setErrors({ strictErrors: {}, softErrors: {} })
    setExceptionToggles(initialExceptionToggles())
    setExceptionComments(initialExceptionComments())
    setSuccessPopup({ type: 'form' })
  }

  return (
    <PageLayout>
      <div className="upload-data-view container">
        <header className="upload-data-view__header">
          <h1 className="upload-data-view__title">Upload Data</h1>
          <p className="upload-data-view__subtitle">
            Enter admission data or import from Excel. Fields are validated (Strict / Soft).
          </p>
        </header>

        <div className="upload-data-view__actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="upload-data-view__file-input"
            onChange={handleUploadExcel}
            aria-label="Upload Excel file"
          />
          <Button
            variant="secondary"
            type="button"
            onClick={() => fileInputRef.current?.click()}
          >
            Upload Excel
          </Button>
          <Button variant="secondary" type="button" onClick={handleDownloadTemplate}>
            Download Template
          </Button>
        </div>
        {saveMessage && (
          <p
            className={`upload-data-view__message ${Object.keys(errors.strictErrors).some((k) => errors.strictErrors[k]) ? 'upload-data-view__message--error' : ''}`}
            role="status"
          >
            {saveMessage}
          </p>
        )}

        {Object.keys(errors.strictErrors).some((k) => errors.strictErrors[k]) && (
          <div className="upload-data-view__blocked-errors" role="alert" aria-live="polite">
            <p className="upload-data-view__blocked-title">You cannot save until these errors are fixed:</p>
            <ul className="upload-data-view__blocked-list">
              {formFields.map((field) => {
                const msg = errors.strictErrors[field.id]
                if (!msg) return null
                return (
                  <li key={field.id} className="upload-data-view__blocked-item">
                    <strong>{field.label}:</strong> {msg}
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {successPopup && (
          <div
            className="upload-data-view__success-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="success-popup-title"
            onClick={() => setSuccessPopup(null)}
          >
            <div
              className="upload-data-view__success-popup"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 id="success-popup-title" className="upload-data-view__success-title">
                Success
              </h2>
              <p className="upload-data-view__success-text">
                {successPopup.type === 'form'
                  ? 'Record saved successfully.'
                  : `Added ${successPopup.addedCount} record(s) from Excel.${successPopup.skippedDuplicates ? ` ${successPopup.skippedDuplicates} duplicate row(s) skipped.` : ''}`}
              </p>
              <div className="upload-data-view__success-actions">
                <Button
                  type="button"
                  onClick={() => {
                    setSuccessPopup(null)
                    navigate('/view')
                  }}
                >
                  View Data
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setSuccessPopup(null)}
                >
                  Stay
                </Button>
              </div>
            </div>
          </div>
        )}

        <Card className="upload-data-view__card">
          <form
            className="upload-data-view__form"
            onSubmit={handleSave}
          >
            {formFields.map((field) => {
              const strictErr = errors.strictErrors[field.id]
              const softErr = errors.softErrors[field.id]
              const isSelect = field.inputType === 'select'
              const isSoft = field.ruleType === 'Soft'
              const exceptionOn = isSoft && exceptionToggles[field.id]
              const isFullWidth = ['fullName', 'email', 'aadhaarNumber'].includes(field.id)

              return (
                <div
                  key={field.id}
                  className={`upload-data-view__field ${isFullWidth ? 'upload-data-view__field--full' : ''} ${strictErr ? 'upload-data-view__field--error' : ''} ${exceptionOn ? 'upload-data-view__field--exception-on' : ''}`}
                >
                  <label htmlFor={field.id} className="upload-data-view__label">
                    {field.label}
                    <span className={`upload-data-view__rule-type upload-data-view__rule-type--${(field.ruleType || '').toLowerCase()}`}>
                      {field.ruleType}
                    </span>
                    {isSoft && (
                      <>
                        <label className="upload-data-view__exception-toggle-inline">
                          <input
                            type="checkbox"
                            checked={exceptionOn}
                            onChange={(e) => setExceptionToggle(field.id, e.target.checked)}
                            className="upload-data-view__exception-checkbox"
                            aria-label={`Allow exception for ${field.label}`}
                          />
                          <span className="upload-data-view__exception-toggle-text">Exception</span>
                        </label>
                        {exceptionOn && (
                          <input
                            id={`exception-comment-${field.id}`}
                            type="text"
                            value={exceptionComments[field.id] ?? ''}
                            onChange={(e) => setExceptionComment(field.id, e.target.value)}
                            placeholder="Comment"
                            className="upload-data-view__exception-comment-inline"
                            aria-label={`Comment for ${field.label} exception`}
                          />
                        )}
                      </>
                    )}
                  </label>
                  {field.rule && (
                    <span className="upload-data-view__rule">{field.rule}</span>
                  )}
                  {isSelect ? (
                    <select
                      id={field.id}
                      name={field.id}
                      value={formValues[field.id] ?? ''}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                      className="upload-data-view__input"
                      aria-invalid={!!strictErr}
                      aria-describedby={strictErr || softErr ? `err-${field.id}` : undefined}
                    >
                      <option value="">Select...</option>
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={field.id}
                      name={field.id}
                      type={field.inputType || 'text'}
                      value={formValues[field.id] ?? ''}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                      placeholder={field.placeholder}
                      min={field.min}
                      max={field.max}
                      maxLength={field.maxLength}
                      className="upload-data-view__input"
                      aria-invalid={!!strictErr}
                      aria-describedby={strictErr || softErr ? `err-${field.id}` : undefined}
                    />
                  )}

                  {strictErr && (
                    <span id={`err-${field.id}`} className="upload-data-view__error upload-data-view__error--strict">
                      {strictErr}
                    </span>
                  )}
                  {softErr && !strictErr && (
                    <span id={`err-${field.id}`} className="upload-data-view__error upload-data-view__error--soft">
                      {softErr} (Soft – turn on exception to ignore)
                    </span>
                  )}
                </div>
              )
            })}

            <div className="upload-data-view__form-actions">
              <p className="upload-data-view__save-note" role="note">
                Records submitted from this form are <strong>approved by default</strong>.
              </p>
              <Button type="submit">
                Save
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </PageLayout>
  )
}
