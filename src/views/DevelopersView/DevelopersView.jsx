import { useState, useCallback } from 'react'
import { PageLayout } from '../../layouts'
import { Card, Button } from '../../components'
import { useAppStore } from '../../store'
import { useFieldsConfig } from '../../contexts/FieldsConfigContext'
import './DevelopersView.css'

const VISIBLE_FIELDS_KEY = 'visibleFields'

const RULE_TYPES = ['Strict', 'Soft']
const INPUT_TYPES = ['text', 'email', 'tel', 'number', 'date', 'select']

function safeStringifyValidation(validation) {
  if (validation == null) return '{}'
  try {
    return typeof validation === 'string' ? validation : JSON.stringify(validation, null, 2)
  } catch {
    return '{}'
  }
}

function safeParseValidation(str) {
  if (str == null || String(str).trim() === '') return {}
  try {
    return JSON.parse(str)
  } catch {
    return null
  }
}

export default function DevelopersView() {
  const store = useAppStore()
  const { fields, addCustomField, removeCustomField, setFieldOverride, isCustomField } = useFieldsConfig()
  const visibleFields = store.get(VISIBLE_FIELDS_KEY) || {}
  const [editingRule, setEditingRule] = useState({})
  const [validationErrors, setValidationErrors] = useState({})
  const [applySuccessMessage, setApplySuccessMessage] = useState(null)

  const [newField, setNewField] = useState({
    id: '',
    label: '',
    ruleType: 'Soft',
    inputType: 'text',
    placeholder: '',
    options: '',
  })

  const isVisible = (fieldId) => visibleFields[fieldId] !== false

  const setVisible = (fieldId, on) => {
    store.set(VISIBLE_FIELDS_KEY, { ...visibleFields, [fieldId]: on })
  }

  const handleAddField = (e) => {
    e.preventDefault()
    const id = (newField.id || '').trim().replace(/\s+/g, '_')
    if (!id) return
    if (fields.some((f) => f.id === id)) {
      return
    }
    const field = {
      id,
      label: (newField.label || id).trim() || id,
      ruleType: newField.ruleType || 'Soft',
      inputType: newField.inputType || 'text',
      placeholder: (newField.placeholder || '').trim() || undefined,
      rule: '',
      validation: {},
    }
    if (field.inputType === 'select' && newField.options) {
      field.options = newField.options.split(',').map((s) => s.trim()).filter(Boolean)
    } else if (field.inputType === 'select') {
      field.options = []
    }
    addCustomField(field)
    store.set(VISIBLE_FIELDS_KEY, { ...visibleFields, [id]: true })
    setNewField({ id: '', label: '', ruleType: 'Soft', inputType: 'text', placeholder: '', options: '' })
  }

  const handleRemoveCustom = (fieldId) => {
    removeCustomField(fieldId)
    const next = { ...visibleFields }
    delete next[fieldId]
    store.set(VISIBLE_FIELDS_KEY, next)
  }

  const getRuleDraft = useCallback((field) => editingRule[field.id]?.rule ?? field.rule ?? '', [editingRule])
  const getValidationDraft = useCallback((field) => editingRule[field.id]?.validation ?? safeStringifyValidation(field.validation), [editingRule])

  const setRuleDraft = (fieldId, rule) => {
    setEditingRule((prev) => ({ ...prev, [fieldId]: { ...prev[fieldId], rule } }))
    setValidationErrors((prev) => {
      const next = { ...prev }
      delete next[fieldId]
      return next
    })
  }
  const setValidationDraft = (fieldId, validation) => {
    setEditingRule((prev) => ({ ...prev, [fieldId]: { ...prev[fieldId], validation } }))
    setValidationErrors((prev) => {
      const next = { ...prev }
      delete next[fieldId]
      return next
    })
  }

  const handleApplyRules = (field) => {
    const rule = getRuleDraft(field).trim()
    const validationStr = getValidationDraft(field)
    const parsed = safeParseValidation(validationStr)
    if (parsed === null) {
      setValidationErrors((prev) => ({ ...prev, [field.id]: 'Invalid JSON. Fix the Validation JSON and try again.' }))
      return
    }
    setValidationErrors((prev) => {
      const next = { ...prev }
      delete next[field.id]
      return next
    })
    setFieldOverride(field.id, { rule: rule || undefined, validation: Object.keys(parsed).length ? parsed : undefined })
    setEditingRule((prev) => {
      const next = { ...prev }
      delete next[field.id]
      return next
    })
    setApplySuccessMessage(`Rule applied for ${field.label}.`)
    setTimeout(() => setApplySuccessMessage(null), 4000)
  }

  const handleResetRules = (field) => {
    setFieldOverride(field.id, null)
    setEditingRule((prev) => {
      const next = { ...prev }
      delete next[field.id]
      return next
    })
    setValidationErrors((prev) => {
      const next = { ...prev }
      delete next[field.id]
      return next
    })
  }

  return (
    <PageLayout>
      <div className="developers-view container">
        <header className="developers-view__header">
          <h1 className="developers-view__title">Developers Area</h1>
          <p className="developers-view__subtitle">
            Control which form fields are shown when taking input (Upload Data form and Excel import). Add custom fields (stored in browser). By default all are on.
          </p>
        </header>

        <Card className="developers-view__card developers-view__card--add">
          <h2 className="developers-view__card-title">Add custom field</h2>
          <p className="developers-view__card-text">
            Custom fields are stored in this browser only (localStorage). They appear in the form and Excel template after adding.
          </p>
          <form className="developers-view__add-form" onSubmit={handleAddField}>
            <div className="developers-view__add-row">
              <label className="developers-view__add-label">
                ID (unique, e.g. department)
                <input
                  type="text"
                  value={newField.id}
                  onChange={(e) => setNewField((p) => ({ ...p, id: e.target.value }))}
                  placeholder="e.g. department"
                  className="developers-view__add-input"
                  required
                />
              </label>
              <label className="developers-view__add-label">
                Label
                <input
                  type="text"
                  value={newField.label}
                  onChange={(e) => setNewField((p) => ({ ...p, label: e.target.value }))}
                  placeholder="Display name"
                  className="developers-view__add-input"
                />
              </label>
            </div>
            <div className="developers-view__add-row">
              <label className="developers-view__add-label">
                Rule type
                <select
                  value={newField.ruleType}
                  onChange={(e) => setNewField((p) => ({ ...p, ruleType: e.target.value }))}
                  className="developers-view__add-input"
                >
                  {RULE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="developers-view__add-label">
                Input type
                <select
                  value={newField.inputType}
                  onChange={(e) => setNewField((p) => ({ ...p, inputType: e.target.value }))}
                  className="developers-view__add-input"
                >
                  {INPUT_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="developers-view__add-row">
              <label className="developers-view__add-label">
                Placeholder
                <input
                  type="text"
                  value={newField.placeholder}
                  onChange={(e) => setNewField((p) => ({ ...p, placeholder: e.target.value }))}
                  placeholder="Optional"
                  className="developers-view__add-input"
                />
              </label>
              {newField.inputType === 'select' && (
                <label className="developers-view__add-label">
                  Options (comma-separated)
                  <input
                    type="text"
                    value={newField.options}
                    onChange={(e) => setNewField((p) => ({ ...p, options: e.target.value }))}
                    placeholder="e.g. A, B, C"
                    className="developers-view__add-input"
                  />
                </label>
              )}
            </div>
            <Button type="submit">Add field</Button>
          </form>
        </Card>

        <Card className="developers-view__card developers-view__card--fields">
          <h2 className="developers-view__card-title">Form fields</h2>
          <p className="developers-view__card-text">
            For each field: toggle visibility, edit the rule text and validation (JSON). Changes apply to form and Excel. Reset to restore config defaults.
          </p>
          {applySuccessMessage && (
            <p className="developers-view__apply-success" role="status">
              {applySuccessMessage}
            </p>
          )}
          <ul className="developers-view__field-list">
            {fields.map((field) => (
              <li key={field.id} className="developers-view__field-item">
                <div className="developers-view__field-header">
                  <div className="developers-view__field-info">
                    <span className="developers-view__field-label">{field.label}</span>
                    <span className={`developers-view__field-type developers-view__field-type--${(field.ruleType || '').toLowerCase()}`}>
                      {field.ruleType}
                    </span>
                    {isCustomField(field.id) && (
                      <span className="developers-view__field-badge">Custom</span>
                    )}
                  </div>
                  <div className="developers-view__field-actions">
                    {isCustomField(field.id) && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => handleRemoveCustom(field.id)}
                        className="developers-view__remove-btn"
                      >
                        Remove
                      </Button>
                    )}
                    <label className="developers-view__switch">
                      <input
                        type="checkbox"
                        checked={isVisible(field.id)}
                        onChange={(e) => setVisible(field.id, e.target.checked)}
                        className="developers-view__switch-input"
                        aria-label={`Show ${field.label} in input form`}
                      />
                      <span className="developers-view__switch-track" aria-hidden>
                        <span className="developers-view__switch-thumb" />
                      </span>
                    </label>
                  </div>
                </div>
                <div className="developers-view__field-rules">
                  {validationErrors[field.id] && (
                    <p className="developers-view__field-error" role="alert">
                      {validationErrors[field.id]}
                    </p>
                  )}
                  <label className="developers-view__rules-label">
                    Rule (display text)
                    <input
                      type="text"
                      className="developers-view__rules-input"
                      value={getRuleDraft(field)}
                      onChange={(e) => setRuleDraft(field.id, e.target.value)}
                      placeholder="e.g. Cannot be blank. Min 2 characters."
                    />
                  </label>
                  <label className="developers-view__rules-label">
                    Validation (JSON)
                    <textarea
                      className="developers-view__rules-textarea"
                      value={getValidationDraft(field)}
                      onChange={(e) => setValidationDraft(field.id, e.target.value)}
                      placeholder='{"required": true, "minLength": 2}'
                      rows={3}
                      spellCheck={false}
                    />
                  </label>
                  <div className="developers-view__rules-actions">
                    <Button type="button" onClick={() => handleApplyRules(field)}>
                      Apply
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => handleResetRules(field)}>
                      Reset to default
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="developers-view__card">
          <h2 className="developers-view__card-title">Config source</h2>
          <p className="developers-view__card-text">
            Base field definitions are loaded at runtime from <code>/admissionFieldsConfig.json</code> (in <code>public/</code>). Custom fields are stored in this browser (localStorage) and merged with the base config.
          </p>
        </Card>
      </div>
    </PageLayout>
  )
}
