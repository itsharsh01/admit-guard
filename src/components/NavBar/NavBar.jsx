import { useState, useCallback, useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAppStoreOptional } from '../../store'
import './NavBar.css'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/upload', label: 'Upload Data', end: false },
  { to: '/view', label: 'View Data', end: false },
  { to: '/developers', label: 'Developers Area', end: false },
]

function SunIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

function LogoIcon() {
  return (
    <svg className="navbar__logo" viewBox="0 0 32 32" fill="none" aria-hidden>
      <path d="M16 2L4 8v8c0 6.5 5.2 11.8 12 13 6.8-1.2 12-6.5 12-13V8L16 2z" fill="currentColor" opacity="0.9" />
      <path d="M14 18l-3-3 1.4-1.4L14 15.2l5.6-5.6L21 11l-7 7z" fill="currentColor" />
    </svg>
  )
}

export default function NavBar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const store = useAppStoreOptional()
  const theme = store?.get('theme') ?? 'light'

  const closeMenu = useCallback(() => setMenuOpen(false), [])

  useEffect(() => {
    closeMenu()
  }, [location.pathname, closeMenu])

  const toggleTheme = () => {
    store?.set('theme', theme === 'dark' ? 'light' : 'dark')
  }

  return (
    <nav className="navbar" role="navigation" aria-label="Main">
      <div className="navbar__inner container">
        <NavLink to="/" className="navbar__brand" onClick={closeMenu} end>
          <LogoIcon />
          <span className="navbar__brand-text">Admit Guard</span>
        </NavLink>

        <div className="navbar__right">
          <button
            type="button"
            className="navbar__toggle"
            aria-expanded={menuOpen}
            aria-controls="navbar-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="navbar__toggle-icon" aria-hidden />
          </button>
          <ul
            id="navbar-menu"
            className={`navbar__menu ${menuOpen ? 'navbar__menu--open' : ''}`}
          >
            {NAV_ITEMS.map(({ to, label, end }) => (
              <li key={to} className="navbar__item">
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `navbar__link ${isActive ? 'navbar__link--active' : ''}`
                  }
                  onClick={closeMenu}
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
          {store && (
            <button
              type="button"
              className="navbar__theme-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
          )}
        </div>
      </div>
    </nav>
  )
}
