import { useEffect, useState } from 'react'
import {
  DashboardLayout,
  SidebarButton,
  UsersIcon,
  BranchIcon,
  ComputerIcon,
  DocumentIcon,
  NetworkIcon,
  PreventiveIcon,
  SettingsIcon,
  ShieldIcon,
} from '../../shared/components/DashboardLayout.jsx'
import BranchDirectory from '../../shared/components/BranchDirectory.jsx'
import { BranchEntryContent } from '../ambassador/branchentry.jsx'
import { ComputerWorkbookContent } from '../ambassador/computerWorkbook.jsx'
import { fetchBranchDirectory } from '../ambassador/branchStore.js'
import { CreateUser } from './createuser.jsx'
import { fetchUserSummary } from './userStore.js'
import SettingsContent from '../../shared/components/SettingsContent.jsx'
import ItRelatedInfoContent from '../../shared/components/ItRelatedInfoContent.jsx'
import { MtoStatusContent } from '../../shared/components/MtoStatus.jsx'
import { NetworkReportContent } from './NetworkReport.jsx'
import PreventiveOperation from './priventive.jsx'

function ServiceDeskManagerDashboard({ username }) {
  const [activeView, setActiveView] = useState(window.location.pathname.endsWith('/settings') ? 'settings' : 'overview')
  const [branchCount, setBranchCount] = useState(0)
  const [userSummary, setUserSummary] = useState({ totalUsers: 0, ambassadors: 0, sectionHeads: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([fetchBranchDirectory(), fetchUserSummary()])
      .then(([branchDirectory, loadedSummary]) => {
        setBranchCount(branchDirectory.length)
        setUserSummary(loadedSummary)
      })
      .catch((loadError) => setError(loadError.message))
      .finally(() => setIsLoading(false))
  }, [])

  const navAction = (
    <div className="flex flex-col items-stretch gap-1.5">
      <SidebarButton
        active={activeView === 'create-user'}
        onClick={() => setActiveView('create-user')}
        icon={<UsersIcon />}
      >
        User Management
      </SidebarButton>
      <SidebarButton
        active={activeView === 'manage-branches'}
        onClick={() => setActiveView('manage-branches')}
        icon={<BranchIcon />}
      >
        Branch Management
      </SidebarButton>
      <SidebarButton
        active={activeView === 'computers'}
        onClick={() => setActiveView('computers')}
        icon={<ComputerIcon />}
      >
        Computer Management
      </SidebarButton>
      <SidebarButton
        active={activeView === 'mto-status'}
        onClick={() => setActiveView('mto-status')}
        icon={<ShieldIcon />}
      >
        MTO Status
      </SidebarButton>
      <SidebarButton
        active={activeView === 'network-report'}
        onClick={() => setActiveView('network-report')}
        icon={<NetworkIcon />}
      >
        Network Report
      </SidebarButton>
      <SidebarButton
        active={activeView === 'it-related-info'}
        onClick={() => setActiveView('it-related-info')}
        icon={<DocumentIcon />}
      >
        IT Related Info
      </SidebarButton>
      <SidebarButton
        active={activeView === 'preventive-operations'}
        onClick={() => setActiveView('preventive-operations')}
        icon={<PreventiveIcon />}
      >
        Preventive
      </SidebarButton>
      <SidebarButton
        active={activeView === 'settings'}
        onClick={() => setActiveView('settings')}
        icon={<SettingsIcon />}
      >
        Settings
      </SidebarButton>
    </div>
  )

  function handleCreated(user) {
    const isCountedUser = ['ambassador', 'service-desk-manager', 'section-head'].includes(user.role)
    setUserSummary((current) => ({
      totalUsers: current.totalUsers + (isCountedUser ? 1 : 0),
      ambassadors: current.ambassadors + (user.role === 'ambassador' ? 1 : 0),
      sectionHeads: current.sectionHeads + (user.role === 'section-head' ? 1 : 0),
    }))
  }

  return (
    <DashboardLayout roleId="service-desk-manager" username={username} navAction={navAction} dashboardActive={activeView === 'overview'}>
      {activeView === 'create-user' ? <CreateUser onCreated={handleCreated} username={username} /> : activeView === 'computers' ? (
        <ComputerWorkbookContent username={username} roleId="service-desk-manager" onBack={() => setActiveView('overview')} />
      ) : activeView === 'manage-branches' ? (
        <BranchEntryContent username={username} roleId="service-desk-manager" onBack={() => setActiveView('overview')} />
      ) : activeView === 'mto-status' ? (
        <MtoStatusContent username={username} roleId="service-desk-manager" onBack={() => setActiveView('overview')} />
      ) : activeView === 'network-report' ? (
        <NetworkReportContent username={username} onBack={() => setActiveView('overview')} />
      ) : activeView === 'settings' ? (
        <SettingsContent username={username} />
      ) : activeView === 'it-related-info' ? (
        <ItRelatedInfoContent canManage />
      ) : activeView === 'preventive-operations' ? (
        <PreventiveOperation />
      ) : (
        <main>
          <div className="mb-8">
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-[#e09f1f]">Service desk operations</p>
            <h1 className="text-3xl font-bold text-[#102d54] sm:text-4xl">Team access</h1>
            <p className="mt-2 text-[#718096]">Create and monitor the operational accounts responsible for branch support.</p>
          </div>
          {error && <p className="mb-5 rounded-lg border border-[#f2c5c2] bg-[#fff7f6] p-3 text-sm text-[#c2413b]" role="alert">{error}</p>}
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {[
              ['Total branches', branchCount],
              ['Total users', userSummary.totalUsers],
              ['Ambassadors', userSummary.ambassadors],
              ['Section Heads', userSummary.sectionHeads],
            ].map(([label, value]) => (
              <section key={label} className="rounded-lg border border-[#e0e7ec] bg-white p-5 shadow-[0_3px_10px_rgba(16,45,84,0.08)]">
                <p className="text-sm font-medium text-[#718096]">{label}</p>
                <p className="mt-3 text-3xl font-bold text-[#102d54]">{isLoading ? '—' : value}</p>
              </section>
            ))}
          </div>
          <div className="mt-7">
            <BranchDirectory title="All branches" showStats={false} />
          </div>
        </main>
      )}
    </DashboardLayout>
  )
}

export default ServiceDeskManagerDashboard