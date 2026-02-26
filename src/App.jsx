import { Routes, Route } from 'react-router-dom'
import { AppStoreProvider } from './store'
import { ThemeSync } from './components'
import { AppLayout } from './layouts'
import DashboardView from './views/DashboardView'
import UploadDataView from './views/UploadDataView'
import ViewDataView from './views/ViewDataView'
import DevelopersView from './views/DevelopersView'

export default function App() {
  return (
    <AppStoreProvider>
      <ThemeSync />
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardView />} />
          <Route path="/upload" element={<UploadDataView />} />
          <Route path="/view" element={<ViewDataView />} />
          <Route path="/developers" element={<DevelopersView />} />
        </Route>
      </Routes>
    </AppStoreProvider>
  )
}
