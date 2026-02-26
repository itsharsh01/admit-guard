import { useState, useRef } from 'react'
import * as XLSX from 'xlsx'
import { PageLayout } from '../../layouts'
import { Card, Button } from '../../components'
import {
  UPLOAD_FORM_FIELDS,
  getEmptyFormValues,
} from '../../data/uploadFormFields'
import './UploadDataView.css'

const EXCEL_HEADERS = UPLOAD_FORM_FIELDS.map((f) => f.label)

export default function UploadDataView() {
  const [formValues, setFormValues] = useState(getEmptyFormValues())
  const fileInputRef = useRef(null)

  const handleChange = (fieldId, value) => {
    setFormValues((prev) => ({ ...prev, [fieldId]: String(value ?? '') }))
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
        const json = XLSX.utils.sheet_to_json(firstSheet, { header: 1 })
        if (json.length < 2) return // need header + at least one row
        const headers = json[0].map((h) => (h != null ? String(h).trim() : ''))
        const firstRow = json[1]
        const mapped = {}
        UPLOAD_FORM_FIELDS.forEach((f) => {
          const colIndex = headers.findIndex(
            (h) => h === f.label || h === f.id
          )
          const raw = colIndex >= 0 ? firstRow[colIndex] : ''
          mapped[f.id] = raw != null ? String(raw).trim() : ''
        })
        setFormValues((prev) => ({ ...prev, ...mapped }))
      } catch (err) {
        console.error('Excel parse error', err)
      }
    }
    reader.readAsArrayBuffer(file)
    e.target.value = ''
  }

  const handleDownloadExcel = () => {
    const row = EXCEL_HEADERS.map((h) => {
      const field = UPLOAD_FORM_FIELDS.find((f) => f.label === h)
      return formValues[field.id] ?? ''
    })
    const ws = XLSX.utils.aoa_to_sheet([EXCEL_HEADERS, row])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Admission Data')
    XLSX.writeFile(wb, 'admission-data.xlsx')
  }

  const handleDownloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([EXCEL_HEADERS])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Template')
    XLSX.writeFile(wb, 'admission-data-template.xlsx')
  }

  return (
    <PageLayout>
      <div className="upload-data-view container">
        <header className="upload-data-view__header">
          <h1 className="upload-data-view__title">Upload Data</h1>
          <p className="upload-data-view__subtitle">
            Enter admission data or import from Excel. Data is validated against admission rules.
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
          <Button type="button" onClick={handleDownloadExcel}>
            Download Excel
          </Button>
        </div>

        <Card className="upload-data-view__card">
          <form
            className="upload-data-view__form"
            onSubmit={(e) => e.preventDefault()}
          >
            {UPLOAD_FORM_FIELDS.map((field) => (
              <div key={field.id} className="upload-data-view__field">
                <label
                  htmlFor={field.id}
                  className="upload-data-view__label"
                >
                  {field.label}
                </label>
                {field.rule && (
                  <span className="upload-data-view__rule">{field.rule}</span>
                )}
                {field.type === 'select' ? (
                  <select
                    id={field.id}
                    name={field.id}
                    value={formValues[field.id] ?? ''}
                    onChange={(e) => handleChange(field.id, e.target.value)}
                    className="upload-data-view__input"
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
                    type={field.type}
                    value={formValues[field.id] ?? ''}
                    onChange={(e) => handleChange(field.id, e.target.value)}
                    placeholder={field.placeholder}
                    min={field.min}
                    max={field.max}
                    maxLength={field.maxLength}
                    className="upload-data-view__input"
                  />
                )}
              </div>
            ))}
          </form>
        </Card>
      </div>
    </PageLayout>
  )
}
