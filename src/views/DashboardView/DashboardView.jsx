import { PageLayout } from '../../layouts'
import { Card } from '../../components'
import './DashboardView.css'

export default function DashboardView() {
  return (
    <PageLayout>
      <div className="dashboard-view container">
        <header className="dashboard-view__header">
          <h1 className="dashboard-view__title">Dashboard</h1>
          <p className="dashboard-view__subtitle">
            Overview of admission data validation and compliance.
          </p>
        </header>
        <div className="dashboard-view__grid">
          <Card>
            <h2 className="dashboard-view__card-title">Summary</h2>
            <p className="dashboard-view__card-text">
              Key metrics and validation status will appear here.
            </p>
          </Card>
          <Card>
            <h2 className="dashboard-view__card-title">Recent Activity</h2>
            <p className="dashboard-view__card-text">
              Latest uploads and validation runs.
            </p>
          </Card>
        </div>
      </div>
    </PageLayout>
  )
}
