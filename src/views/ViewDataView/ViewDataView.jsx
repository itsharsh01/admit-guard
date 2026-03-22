import { useState } from 'react'
import { PageLayout } from '../../layouts'
import { Card, Button } from '../../components'
import { useAppStore } from '../../store'
import { useFieldsConfig } from '../../contexts/FieldsConfigContext'
import { ADMISSION_RECORDS_KEY } from '../../data/admissionRecordsStorage'
import './ViewDataView.css'

export default function ViewDataView() {
  const store = useAppStore()
  const { fields } = useFieldsConfig()
  const records = Array.isArray(store.get(ADMISSION_RECORDS_KEY))
    ? store.get(ADMISSION_RECORDS_KEY)
    : []
  const [viewingRecord, setViewingRecord] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const openRecord = (r) => {
    setViewingRecord({
      ...r,
      exceptionComments: r.exceptionComments ? { ...r.exceptionComments } : {},
    })
  }

  const updateRecordStatus = (id, status) => {
    const next = records.map((rec) =>
      rec.id === id ? { ...rec, status } : rec
    )
    store.set(ADMISSION_RECORDS_KEY, next)
    setViewingRecord((prev) => (prev?.id === id ? { ...prev, status } : prev))
  }

  const handleFieldChange = (fieldId, value) => {
    setViewingRecord((prev) => (prev ? { ...prev, [fieldId]: String(value ?? '') } : null))
  }

  const setExceptionToggle = (fieldId, on) => {
    setViewingRecord((prev) => {
      if (!prev) return null
      const nextComments = { ...(prev.exceptionComments || {}) }
      if (on) {
        nextComments[fieldId] = nextComments[fieldId] || ''
      } else {
        delete nextComments[fieldId]
      }
      return { ...prev, exceptionComments: nextComments }
    })
  }

  const setExceptionComment = (fieldId, text) => {
    setViewingRecord((prev) => {
      if (!prev) return null
      const nextComments = { ...(prev.exceptionComments || {}) }
      nextComments[fieldId] = String(text ?? '')
      return { ...prev, exceptionComments: nextComments }
    })
  }

  const handleSave = () => {
    if (!viewingRecord?.id) return
    const next = records.map((r) =>
      r.id === viewingRecord.id ? { ...viewingRecord } : r
    )
    store.set(ADMISSION_RECORDS_KEY, next)
    setViewingRecord((prev) => (prev ? { ...prev } : null))
  }

  const handleApprove = () => {
    if (viewingRecord?.id) {
      updateRecordStatus(viewingRecord.id, 'approved')
    }
  }

  const handleReject = () => {
    if (viewingRecord?.id) {
      updateRecordStatus(viewingRecord.id, 'rejected')
    }
  }

  const closeModal = () => setViewingRecord(null)

  const statusLabel = (s) => {
    if (s === 'approved') return 'Approved'
    if (s === 'rejected') return 'Rejected'
    return 'Pending'
  }

  const escapeCsvCell = (val) => {
    const s = val == null ? '' : String(val).trim()
    if (/[,"\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }

  const filteredRecords = (() => {
    let list = records
    if (statusFilter !== 'all') {
      list = list.filter((r) => (r.status || 'pending') === statusFilter)
    }
    const q = (searchQuery || '').trim().toLowerCase()
    if (q) {
      list = list.filter((r) => {
        const searchable = [
          r.fullName,
          r.email,
          r.phone,
          r.interviewStatus,
          r.aadhaarNumber,
          r.highestQualification,
          ...fields.map((f) => r[f.id]),
        ]
          .filter(Boolean)
          .map((v) => String(v).toLowerCase())
        return searchable.some((v) => v.includes(q))
      })
    }
    return list
  })()

  const handleExportCsv = () => {
    const headers = [...fields.map((f) => f.label), 'Status']
    const rows = [headers.map(escapeCsvCell).join(',')]
    filteredRecords.forEach((r) => {
      const row = [
        ...fields.map((f) => escapeCsvCell(r[f.id])),
        escapeCsvCell(statusLabel(r.status)),
      ]
      rows.push(row.join(','))
    })
    const csv = rows.join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `admission-records-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <PageLayout>
      <div className="view-data-view container">
        <header className="view-data-view__header">
          <div className="view-data-view__header-top">
            <div>
              <h1 className="view-data-view__title">View Data</h1>
              <p className="view-data-view__subtitle">
                Browse and edit admission records.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={handleExportCsv}
              disabled={filteredRecords.length === 0}
              aria-label="Export records to CSV"
            >
              Export to CSV
            </Button>
          </div>
        </header>
        <Card className="view-data-view__card">
          {records.length > 0 && (
            <div className="view-data-view__filters">
              <div className="view-data-view__search-wrap">
                <input
                  type="search"
                  className="view-data-view__search"
                  placeholder="Search by name, email, phone…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search records"
                />
              </div>
              <div className="view-data-view__status-filters" role="group" aria-label="Filter by status">
                {['all', 'approved', 'pending', 'rejected'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`view-data-view__status-btn ${statusFilter === status ? 'view-data-view__status-btn--active' : ''}`}
                    onClick={() => setStatusFilter(status)}
                    aria-pressed={statusFilter === status}
                  >
                    {status === 'all' ? 'All' : statusLabel(status)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {records.length === 0 ? (
            <div className="view-data-view__empty">
              <p>No records yet. Add data via the form on Upload Data or upload an Excel file.</p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="view-data-view__empty">
              <p>No matching records. Try a different search or status filter.</p>
            </div>
          ) : (
            <div className="view-data-view__table-wrap">
              <table className="view-data-view__table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Interview result</th>
                    <th>View</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((r) => (
                    <tr
                      key={r.id}
                      className={r.status === 'rejected' ? 'view-data-view__row view-data-view__row--rejected' : 'view-data-view__row'}
                    >
                      <td className="view-data-view__name">{r.fullName || '—'}</td>
                      <td className="view-data-view__email">{r.email || '—'}</td>
                      <td className="view-data-view__interview">{r.interviewStatus || '—'}</td>
                      <td>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => openRecord(r)}
                        >
                          View
                        </Button>
                      </td>
                      <td>
                        <span className={`view-data-view__status view-data-view__status--${r.status || 'pending'}`}>
                          {statusLabel(r.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {viewingRecord && (
        <div
          className="view-data-view__modal-overlay"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="view-record-title"
        >
          <div
            className="view-data-view__modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="view-data-view__modal-header">
              <h2 id="view-record-title">Record: {viewingRecord.fullName || '—'}</h2>
              <button
                type="button"
                className="view-data-view__modal-close"
                onClick={closeModal}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <div className="view-data-view__modal-body">
              <form className="view-data-view__form" onSubmit={(e) => e.preventDefault()}>
                {fields.map((field) => {
                  const isSelect = field.inputType === 'select'
                  const value = viewingRecord[field.id] ?? ''
                  const isSoft = field.ruleType === 'Soft'
                  const exceptionOn = isSoft && !!viewingRecord.exceptionComments?.[field.id]
                  const isFullWidth = ['fullName', 'email', 'aadhaarNumber'].includes(field.id)
                  const isReadOnly = viewingRecord.status === 'approved'
                  return (
                    <div
                      key={field.id}
                      className={`view-data-view__field ${isFullWidth ? 'view-data-view__field--full' : ''} ${exceptionOn ? 'view-data-view__field--exception-on' : ''} ${isReadOnly ? 'view-data-view__field--readonly' : ''}`}
                    >
                      <label className="view-data-view__label" htmlFor={`view-${field.id}`}>
                        {field.label}
                        <span className={`view-data-view__rule-type view-data-view__rule-type--${(field.ruleType || '').toLowerCase()}`}>
                          {field.ruleType}
                        </span>
                        {isSoft && (
                          <label className="view-data-view__exception-toggle-view">
                            <input
                              type="checkbox"
                              checked={exceptionOn}
                              onChange={(e) => setExceptionToggle(field.id, e.target.checked)}
                              disabled={isReadOnly}
                              aria-label={`Allow exception for ${field.label}`}
                              className="view-data-view__exception-checkbox"
                            />
                            <span className="view-data-view__exception-toggle-text">Exception</span>
                          </label>
                        )}
                      </label>
                      {field.rule && (
                        <span className="view-data-view__rule">{field.rule}</span>
                      )}
                      {isSelect ? (
                        <select
                          id={`view-${field.id}`}
                          className="view-data-view__input"
                          value={value}
                          onChange={(e) => handleFieldChange(field.id, e.target.value)}
                          disabled={isReadOnly}
                        >
                          <option value="">Select...</option>
                          {(field.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={`view-${field.id}`}
                          type={field.inputType || 'text'}
                          className="view-data-view__input"
                          value={value}
                          onChange={(e) => handleFieldChange(field.id, e.target.value)}
                          placeholder={field.placeholder}
                          min={field.min}
                          max={field.max}
                          maxLength={field.maxLength}
                          readOnly={isReadOnly}
                        />
                      )}
                      {isSoft && exceptionOn && (
                        <input
                          type="text"
                          value={viewingRecord.exceptionComments?.[field.id] ?? ''}
                          onChange={(e) => setExceptionComment(field.id, e.target.value)}
                          placeholder="Comment"
                          className="view-data-view__exception-comment-inline"
                          aria-label={`Comment for ${field.label} exception`}
                          readOnly={isReadOnly}
                        />
                      )}
                    </div>
                  )
                })}

                <div className="view-data-view__form-actions">
                  <span className="view-data-view__current-status">
                    Status: <strong>{statusLabel(viewingRecord.status)}</strong>
                  </span>
                  {viewingRecord.status === 'pending' && (
                    <div className="view-data-view__action-buttons">
                      <Button type="button" variant="secondary" onClick={handleSave}>
                        Save changes
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={handleReject}
                      >
                        Reject
                      </Button>
                      <Button type="button" onClick={handleApprove}>
                        Approve
                      </Button>
                    </div>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </PageLayout>
  )
}
