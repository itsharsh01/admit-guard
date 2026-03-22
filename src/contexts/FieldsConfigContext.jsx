/**
 * Fields config loaded at runtime from public/admissionFieldsConfig.json.
 * Merges with customFields from store (localStorage). Single source for form/validation/Excel.
 */

import { createContext, useContext, useCallback, useMemo, useState, useEffect } from 'react'
import { useAppStore } from '../store'
import {
  getEmptyFormValues as getEmptyFormValuesFromFields,
  getFormFieldsForInput as getFormFieldsForInputFromFields,
  getSoftFieldIds as getSoftFieldIdsFromFields,
  getAllFieldIds as getAllFieldIdsFromFields,
} from '../data/uploadFormFields'

const CONFIG_URL = '/admissionFieldsConfig.json'
const CUSTOM_FIELDS_KEY = 'customFields'
const FIELD_OVERRIDES_KEY = 'fieldOverrides'

const FieldsConfigContext = createContext(null)

export function FieldsConfigProvider({ children }) {
  const store = useAppStore()
  const [baseConfig, setBaseConfig] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    fetch(CONFIG_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`Config load failed: ${res.status}`)
        return res.json()
      })
      .then((data) => {
        if (!cancelled) {
          setBaseConfig(data)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Failed to load fields config')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  const customFields = store.get(CUSTOM_FIELDS_KEY) || []
  const fieldOverrides = store.get(FIELD_OVERRIDES_KEY) || {}
  const fields = useMemo(() => {
    const base = Array.isArray(baseConfig?.fields) ? baseConfig.fields : []
    const all = [...base, ...customFields]
    return all.map((f) => {
      const over = fieldOverrides[f.id]
      if (!over || typeof over !== 'object') return f
      const defined = Object.fromEntries(Object.entries(over).filter(([, v]) => v !== undefined))
      return Object.keys(defined).length === 0 ? f : { ...f, ...defined }
    })
  }, [baseConfig, customFields, fieldOverrides])

  const addCustomField = useCallback(
    (field) => {
      const current = store.get(CUSTOM_FIELDS_KEY) || []
      if (current.some((f) => f.id === field.id)) return
      store.set(CUSTOM_FIELDS_KEY, [...current, field])
    },
    [store]
  )

  const removeCustomField = useCallback(
    (fieldId) => {
      const current = store.get(CUSTOM_FIELDS_KEY) || []
      store.set(CUSTOM_FIELDS_KEY, current.filter((f) => f.id !== fieldId))
    },
    [store]
  )

  const setFieldOverride = useCallback(
    (fieldId, override) => {
      const current = store.get(FIELD_OVERRIDES_KEY) || {}
      if (override == null || (typeof override === 'object' && Object.keys(override).length === 0)) {
        const next = { ...current }
        delete next[fieldId]
        store.set(FIELD_OVERRIDES_KEY, next)
      } else {
        store.set(FIELD_OVERRIDES_KEY, { ...current, [fieldId]: { ...current[fieldId], ...override } })
      }
    },
    [store]
  )

  const getEmptyFormValues = useCallback(
    () => getEmptyFormValuesFromFields(fields),
    [fields]
  )
  const getFormFieldsForInput = useCallback(
    (visibleFields) => getFormFieldsForInputFromFields(fields, visibleFields),
    [fields]
  )
  const getSoftFieldIds = useCallback(
    () => getSoftFieldIdsFromFields(fields),
    [fields]
  )
  const getAllFieldIds = useCallback(
    () => getAllFieldIdsFromFields(fields),
    [fields]
  )

  const value = useMemo(
    () => ({
      fields,
      loading,
      error,
      addCustomField,
      removeCustomField,
      setFieldOverride,
      getEmptyFormValues,
      getFormFieldsForInput,
      getSoftFieldIds,
      getAllFieldIds,
      isCustomField: (fieldId) => customFields.some((f) => f.id === fieldId),
    }),
    [
      fields,
      loading,
      error,
      addCustomField,
      removeCustomField,
      setFieldOverride,
      getEmptyFormValues,
      getFormFieldsForInput,
      getSoftFieldIds,
      getAllFieldIds,
      customFields,
    ]
  )

  return (
    <FieldsConfigContext.Provider value={value}>
      {children}
    </FieldsConfigContext.Provider>
  )
}

export function useFieldsConfig() {
  const ctx = useContext(FieldsConfigContext)
  if (!ctx) throw new Error('useFieldsConfig must be used inside FieldsConfigProvider')
  return ctx
}

/** Renders children only when config is loaded; shows loading or error otherwise */
export function FieldsConfigGate({ children }) {
  const { loading, error } = useFieldsConfig()
  if (loading) {
    return (
      <div className="fields-config-gate" style={{ padding: '2rem', textAlign: 'center' }}>
        Loading form config…
      </div>
    )
  }
  if (error) {
    return (
      <div className="fields-config-gate fields-config-gate--error" style={{ padding: '2rem', textAlign: 'center' }}>
        <p><strong>Config error</strong></p>
        <p>{error}</p>
        <p>Ensure <code>/admissionFieldsConfig.json</code> is available in the app.</p>
      </div>
    )
  }
  return children
}
