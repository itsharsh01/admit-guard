import { PageLayout } from '../../layouts'
import { Card, Button } from '../../components'
import './ViewDataView.css'

export default function ViewDataView() {
  return (
    <PageLayout>
      <div className="view-data-view container">
        <header className="view-data-view__header">
          <h1 className="view-data-view__title">View Data</h1>
          <p className="view-data-view__subtitle">
            Browse, filter, and export validated admission records.
          </p>
        </header>
        <Card className="view-data-view__card">
          <div className="view-data-view__toolbar">
            <div className="view-data-view__filters">
              <span className="view-data-view__filter-label">Filters</span>
              <Button variant="secondary" type="button">
                Add filter
              </Button>
            </div>
            <Button type="button">Export</Button>
          </div>
          <div className="view-data-view__table-placeholder">
            <p>Data table will render here. Columns: candidate info, validation status, exceptions.</p>
          </div>
        </Card>
      </div>
    </PageLayout>
  )
}
