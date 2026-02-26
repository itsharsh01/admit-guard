import { Outlet } from 'react-router-dom'
import { NavBar } from '../../components'
import './AppLayout.css'

export default function AppLayout() {
  return (
    <div className="app-layout">
      <NavBar />
      <div className="app-layout__body">
        <Outlet />
      </div>
    </div>
  )
}
