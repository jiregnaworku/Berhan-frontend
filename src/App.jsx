import { getRoleByRoute } from './config/roles.js'
import { getAuthenticatedUser } from './features/auth/auth.js'
import AmbassadorDashboard from './modules/ambassador/AmbassadorDashboard.jsx'
import BranchManagerDashboard from './modules/branch-manager/BranchManagerDashboard.jsx'
import ServiceDeskManagerDashboard from './modules/service-desk-manager/ServiceDeskManagerDashboard.jsx'
import SectionHeadDashboard from './modules/section-head/SectionHeadDashboard.jsx'
import SystemAdminDashboard from './modules/system-admin/SystemAdminDashboard.jsx'
import LoginPage from './pages/login page.jsx'
import ForcePasswordChangePage from './pages/ForcePasswordChangePage.jsx'

function App() {
  const path = window.location.pathname
  const user = getAuthenticatedUser()
  const role = getRoleByRoute(path)

  if (user?.must_change_password) {
    return <ForcePasswordChangePage user={user} />
  }

  if (!role) {
    return <LoginPage />
  }

  if (!user || user.role !== role.id) {
    window.location.replace('/login')
    return null
  }

  if (role.id === 'ambassador') {
    return <AmbassadorDashboard username={user.username} />
  }

  if (role.id === 'service-desk-manager') {
    return <ServiceDeskManagerDashboard username={user.username} />
  }

  if (role.id === 'section-head') {
    return <SectionHeadDashboard username={user.username} />
  }

  if (role.id === 'system-admin') {
    return <SystemAdminDashboard username={user.username} />
  }

  return <BranchManagerDashboard username={user.username} />
}

export default App
