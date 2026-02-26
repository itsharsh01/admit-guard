/**
 * Frontend-only app state (MVP – no backend).
 * Persists to localStorage so data survives refresh.
 * Components use this only when they need app-wide state; most stay independent.
 */

import { createContext, useContext, useCallback, useMemo, useState, useEffect } from 'react'

const STORAGE_KEY = 'admit-guard-mvp'

function getSystemTheme() {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const data = raw ? JSON.parse(raw) : {}
    if (data.theme == null) data.theme = getSystemTheme()
    return data
  } catch {
    return { theme: getSystemTheme() }
  }
}

function saveToStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // ignore
  }
}

const AppStoreContext = createContext(null)

export function AppStoreProvider({ children, initialData = {} }) {
  const [data, setData] = useState(() => ({ ...initialData, ...loadFromStorage() }))

  useEffect(() => {
    saveToStorage(data)
  }, [data])

  const set = useCallback((key, value) => {
    setData((prev) => ({ ...prev, [key]: value }))
  }, [])

  const get = useCallback(
    (key) => data[key],
    [data]
  )

  const value = useMemo(
    () => ({ data, set, get }),
    [data, set, get]
  )

  return (
    <AppStoreContext.Provider value={value}>
      {children}
    </AppStoreContext.Provider>
  )
}

export function useAppStore() {
  const ctx = useContext(AppStoreContext)
  if (!ctx) throw new Error('useAppStore must be used inside AppStoreProvider')
  return ctx
}

/** Optional: use only when component needs store. Returns null if outside provider. */
export function useAppStoreOptional() {
  return useContext(AppStoreContext)
}
