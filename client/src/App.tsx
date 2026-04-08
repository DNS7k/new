import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ToastProvider } from './components/ui/Toast'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { AppLayout } from './components/layout/AppLayout'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { MapPage } from './pages/MapPage'
import { PortsTablePage } from './pages/PortsTablePage'
import { RoomsPage } from './pages/RoomsPage'
import { SwitchesPage } from './pages/SwitchesPage'
import { RacksPage } from './pages/RacksPage'
import { ConnectionsPage } from './pages/ConnectionsPage'

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard"  element={<DashboardPage />} />
              <Route path="/mapa"       element={<MapPage />} />
              <Route path="/portas"     element={<PortsTablePage />} />
              <Route path="/salas"      element={<RoomsPage />} />
              <Route path="/switches"   element={<SwitchesPage />} />
              <Route path="/racks"      element={<RacksPage />} />
              <Route path="/conexoes"   element={<ConnectionsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  )
}
