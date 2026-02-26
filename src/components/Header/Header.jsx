/**
 * Header – standalone. Receives title and optional actions via props.
 */

import './Header.css'

export default function Header({ title = 'Admit Guard', children }) {
  return (
    <header className="header">
      <div className="header__inner container">
        <h1 className="header__title">{title}</h1>
        {children && <div className="header__actions">{children}</div>}
      </div>
    </header>
  )
}
