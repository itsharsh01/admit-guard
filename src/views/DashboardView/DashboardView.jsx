import { PageLayout } from '../../layouts'
import { Card, Button } from '../../components'
import { useAppStore } from '../../store'
import { ADMISSION_RECORDS_KEY } from '../../data/admissionRecordsStorage'
import './DashboardView.css'

export default function DashboardView() {
  const store = useAppStore()
  const records = Array.isArray(store.get(ADMISSION_RECORDS_KEY))
    ? store.get(ADMISSION_RECORDS_KEY)
    : []

  const pending = records.filter((r) => r.status === 'pending')
  const approved = records.filter((r) => r.status === 'approved')
  const rejected = records.filter((r) => r.status === 'rejected')

  const handleApprove = (id) => {
    const next = records.map((r) =>
      r.id === id ? { ...r, status: 'approved' } : r
    )
    store.set(ADMISSION_RECORDS_KEY, next)
  }

  return (
    <PageLayout>
      <div className="dashboard-view container">
        <header className="dashboard-view__header">
          <h1 className="dashboard-view__title">Dashboard</h1>
          <p className="dashboard-view__subtitle">
            Overview of admission data. Save entries from Upload Data, then approve here.
          </p>
        </header>

        <div className="dashboard-view__grid">
          <Card>
            <h2 className="dashboard-view__card-title">Summary</h2>
            <p className="dashboard-view__card-text">
              <strong>{records.length}</strong> total · <strong>{pending.length}</strong> pending · <strong>{approved.length}</strong> approved · <strong>{rejected.length}</strong> rejected
            </p>
          </Card>
          <Card>
            <h2 className="dashboard-view__card-title">Recent Activity</h2>
            <p className="dashboard-view__card-text">
              {records.length === 0
                ? 'No records yet. Add data from Upload Data and Save.'
                : `Latest: ${records[records.length - 1]?.fullName || '—'} (${records[records.length - 1]?.status || '—'})`}
            </p>
          </Card>
        </div>

        {records.length > 0 && (
          <Card className="dashboard-view__list-card">
            <h2 className="dashboard-view__card-title">Records</h2>
            <ul className="dashboard-view__list">
              {records.map((r) => (
                <li key={r.id} className="dashboard-view__item">
                  <div className="dashboard-view__item-main">
                    <span className="dashboard-view__item-name">{r.fullName || '—'}</span>
                    <span className="dashboard-view__item-email">{r.email || '—'}</span>
                    <span className={`dashboard-view__item-status dashboard-view__item-status--${r.status}`}>
                      {r.status}
                    </span>
                  </div>
                  {r.status === 'pending' && (
                    <Button
                      type="button"
                      onClick={() => handleApprove(r.id)}
                    >
                      Approve
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </PageLayout>
  )
}
