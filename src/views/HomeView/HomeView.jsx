/**
 * Home view – composes layout + components. Uses store only for demo state.
 * Can be replaced or removed; other views stay independent.
 */

import { PageLayout } from '../../layouts'
import { Header, Button, Card } from '../../components'
import { useAppStoreOptional } from '../../store'
import './HomeView.css'

export default function HomeView() {
  const store = useAppStoreOptional()
  const count = store ? store.get('demoCount') ?? 0 : 0

  const handleIncrement = () => {
    if (store) store.set('demoCount', count + 1)
  }

  return (
    <>
      <Header
        title="Admit Guard"
        children={
          store && (
            <Button variant="secondary" onClick={handleIncrement}>
              Count: {count}
            </Button>
          )
        }
      />
      <PageLayout>
        <div className="home-view container">
          <Card>
            <h2 className="home-view__heading">MVP – Frontend only</h2>
            <p className="home-view__text">
              Data is kept in the browser (no backend). The count above persists after refresh via localStorage.
            </p>
            <p className="home-view__text home-view__text--muted">
              Build new views and components in <code>src/views</code> and <code>src/components</code>. Each component works independently and receives data via props or optional store.
            </p>
          </Card>
        </div>
      </PageLayout>
    </>
  )
}
