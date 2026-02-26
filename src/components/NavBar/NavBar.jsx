import { useState, useCallback, useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import './NavBar.css'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/upload', label: 'Upload Data', end: false },
  { to: '/view', label: 'View Data', end: false },
  { to: '/developers', label: 'Developers Area', end: false },
]

export default function NavBar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  const closeMenu = useCallback(() => setMenuOpen(false), [])

  useEffect(() => {
    closeMenu()
  }, [location.pathname, closeMenu])

  return (
    <nav className="navbar" role="navigation" aria-label="Main">
      <div className="navbar__inner container">
        <NavLink to="/" className="navbar__brand" onClick={closeMenu} end>
          Admit Guard
        </NavLink>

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
      </div>
    </nav>
  )
}
