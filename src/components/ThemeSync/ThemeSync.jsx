import { useEffect } from 'react'
import { useAppStoreOptional } from '../../store'

const THEME_KEY = 'theme'

export default function ThemeSync() {
  const store = useAppStoreOptional()
  const theme = store?.get(THEME_KEY) ?? 'light'

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  return null
}
