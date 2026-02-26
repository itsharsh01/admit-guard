import { PageLayout } from '../../layouts'
import { Card } from '../../components'
import './DevelopersView.css'

export default function DevelopersView() {
  return (
    <PageLayout>
      <div className="developers-view container">
        <header className="developers-view__header">
          <h1 className="developers-view__title">Developers</h1>
          <p className="developers-view__subtitle">
            API documentation, validation rules reference, and integration guides.
          </p>
        </header>
        <div className="developers-view__grid">
          <Card>
            <h2 className="developers-view__card-title">Validation Rules</h2>
            <p className="developers-view__card-text">
              Reference for all admission data validation rules (strict, soft, system).
            </p>
          </Card>
          <Card>
            <h2 className="developers-view__card-title">API (Coming soon)</h2>
            <p className="developers-view__card-text">
              REST endpoints for programmatic validation and data access.
            </p>
          </Card>
        </div>
      </div>
    </PageLayout>
  )
}
