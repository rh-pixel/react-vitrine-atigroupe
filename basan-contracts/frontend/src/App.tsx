import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AppProvider, useApp } from './store/AppStore'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import ContractsList from './pages/contracts/ContractsList'
import ContractWizard from './pages/contracts/ContractWizard'
import ContractDetail from './pages/contracts/ContractDetail'
import Deposit from './pages/contracts/Deposit'
import Library from './pages/library/Library'
import TemplateEditor from './pages/library/TemplateEditor'
import CalendarPage from './pages/Calendar'
import Validations from './pages/Validations'
import Search from './pages/Search'
import Reports from './pages/Reports'
import Scan from './pages/Scan'
import Notifications from './pages/Notifications'
import Users from './pages/admin/Users'
import Workflows from './pages/admin/Workflows'
import Alerts from './pages/admin/Alerts'
import ImportExport from './pages/admin/ImportExport'
import Audit from './pages/admin/Audit'
import Settings from './pages/admin/Settings'
import type { Role } from './types'

function RequireAuth({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { currentUser } = useApp()
  if (!currentUser) return <Navigate to="/login" replace />
  if (roles && !roles.includes(currentUser.role)) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<RequireAuth><Layout /></RequireAuth>}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/contrats" element={<ContractsList />} />
            <Route path="/contrats/nouveau" element={<ContractWizard />} />
            <Route path="/contrats/depot" element={<Deposit />} />
            <Route path="/contrats/:id" element={<ContractDetail />} />
            <Route path="/bibliotheque" element={<Library />} />
            <Route path="/bibliotheque/nouveau-modele" element={<RequireAuth roles={['juridique', 'admin']}><TemplateEditor /></RequireAuth>} />
            <Route path="/bibliotheque/modele/:id" element={<RequireAuth roles={['juridique', 'admin']}><TemplateEditor /></RequireAuth>} />
            <Route path="/calendrier" element={<CalendarPage />} />
            <Route path="/validations" element={<RequireAuth roles={['n1', 'juridique', 'admin']}><Validations /></RequireAuth>} />
            <Route path="/recherche" element={<Search />} />
            <Route path="/rapports" element={<Reports />} />
            <Route path="/scan" element={<RequireAuth roles={['juridique', 'admin']}><Scan /></RequireAuth>} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/admin/utilisateurs" element={<RequireAuth roles={['admin']}><Users /></RequireAuth>} />
            <Route path="/admin/workflows" element={<RequireAuth roles={['admin']}><Workflows /></RequireAuth>} />
            <Route path="/admin/alertes" element={<RequireAuth roles={['admin']}><Alerts /></RequireAuth>} />
            <Route path="/admin/import-export" element={<RequireAuth roles={['admin']}><ImportExport /></RequireAuth>} />
            <Route path="/admin/audit" element={<RequireAuth roles={['admin']}><Audit /></RequireAuth>} />
            <Route path="/admin/configuration" element={<RequireAuth roles={['admin']}><Settings /></RequireAuth>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </AppProvider>
  )
}
