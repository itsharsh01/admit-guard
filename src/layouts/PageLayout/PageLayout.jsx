/**
 * Page layout – responsive shell. Works independently; only needs children.
 */

import './PageLayout.css'

export default function PageLayout({ children, className = '' }) {
  return (
    <div className={`page-layout ${className}`.trim()}>
      <main className="page-layout__main">
        {children}
      </main>
    </div>
  )
}
