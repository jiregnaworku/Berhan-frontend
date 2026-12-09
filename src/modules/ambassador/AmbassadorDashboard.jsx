import { useEffect, useState } from 'react'
import {
  DashboardLayout,
  SidebarButton,
  BranchIcon,
  NetworkIcon,
  ComputerIcon,
  DocumentIcon,
  SettingsIcon,
  ShieldIcon,
  UsersIcon,
  PreventiveIcon,
} from '../../shared/components/DashboardLayout.jsx'
import BranchDirectory from '../../shared/components/BranchDirectory.jsx'
import { BranchEntryContent } from './branchentry.jsx'
import { NetworkContent } from './network.jsx'
import { ComputerWorkbookContent } from './computerWorkbook.jsx'
import { OthersComputerContent } from './Otherscomputer.jsx'
import { MtoStatusContent } from '../../shared/components/MtoStatus.jsx'
import SettingsContent from '../../shared/components/SettingsContent.jsx'
import ItRelatedInfoContent from '../../shared/components/ItRelatedInfoContent.jsx'
import PreventiveSchedule from './PreventiveSchedule.jsx'

function getInitialView() {
  const p = window.location.pathname
  if (p.endsWith('/settings')) return 'settings'
  if (p.endsWith('/network')) return 'network'
  if (p.endsWith('/computer-workbook')) return 'computer-workbook'
  if (p.endsWith('/other-computers')) return 'other-computers'
  if (p.endsWith('/mto-status')) return 'mto-status'
  if (p.endsWith('/preventive-schedule')) return 'preventive-schedule'
  if (p.endsWith('/branches') || p.endsWith('/add-branch')) return 'add-branch'
  return 'branches'
}

function AmbassadorDashboard({ username }) {
  const [activeView, setActiveView] = useState(getInitialView)
  const [isSwitching, setIsSwitching] = useState(false)
  const [focusBranchId, setFocusBranchId] = useState('')
  const [error] = useState('')

  // branchId is only passed when jumping from a branch popup; sidebar clicks clear it
  function showView(view, branchId = '') {
    setIsSwitching(true)
    setFocusBranchId(branchId)
    setActiveView(view)
    window.history.pushState({}, '', view === 'branches' ? '/dashboard/ambassador' : `/dashboard/ambassador/${view}`)
  }

  // Called from the branch popup on the home page
  function handleViewBranchComputers(branch) {
    if (branch.createdBy === username) {
      showView('computer-workbook')
    } else {
      showView('other-computers', String(branch.id))
    }
  }

  useEffect(() => {
    if (!isSwitching) return undefined
    const timer = window.setTimeout(() => setIsSwitching(false), 350)
    return () => window.clearTimeout(timer)
  }, [activeView, isSwitching])

  const navAction = (
    <div className="flex flex-col items-stretch gap-1.5">
      <SidebarButton
        active={activeView === 'add-branch'}
        isLoading={isSwitching && activeView === 'add-branch'}
        onClick={() => showView('add-branch')}
        icon={<BranchIcon />}
      >
        Branch Management
      </SidebarButton>
      <SidebarButton
        active={activeView === 'network'}
        isLoading={isSwitching && activeView === 'network'}
        onClick={() => showView('network')}
        icon={<NetworkIcon />}
      >
        Network Management
      </SidebarButton>
      <SidebarButton
        active={activeView === 'computer-workbook'}
        isLoading={isSwitching && activeView === 'computer-workbook'}
        onClick={() => showView('computer-workbook')}
        icon={<ComputerIcon />}
      >
        Computer Management
      </SidebarButton>
      <SidebarButton
        active={activeView === 'other-computers'}
        isLoading={isSwitching && activeView === 'other-computers'}
        onClick={() => showView('other-computers')}
        icon={<UsersIcon />}
      >
        Other Computers
      </SidebarButton>
      <SidebarButton
        active={activeView === 'mto-status'}
        isLoading={isSwitching && activeView === 'mto-status'}
        onClick={() => showView('mto-status')}
        icon={<ShieldIcon />}
      >
        MTO Status
      </SidebarButton>
      <SidebarButton
        active={activeView === 'it-related-info'}
        isLoading={isSwitching && activeView === 'it-related-info'}
        onClick={() => showView('it-related-info')}
        icon={<DocumentIcon />}
      >
        IT Related Info
      </SidebarButton>
      <SidebarButton
        active={activeView === 'preventive-schedule'}
        isLoading={isSwitching && activeView === 'preventive-schedule'}
        onClick={() => showView('preventive-schedule')}
        icon={<PreventiveIcon />}
      >
        Preventive Schedule
      </SidebarButton>
      <SidebarButton
        active={activeView === 'settings'}
        isLoading={isSwitching && activeView === 'settings'}
        onClick={() => showView('settings')}
        icon={<SettingsIcon />}
      >
        Settings
      </SidebarButton>
    </div>
  )

  return (
    <DashboardLayout roleId="ambassador" username={username} navAction={navAction}>
      {activeView === 'network' ? (
        <NetworkContent username={username} />
      ) : activeView === 'add-branch' ? (
        <BranchEntryContent onBack={() => showView('branches')} username={username} />
      ) : activeView === 'computer-workbook' ? (
        <ComputerWorkbookContent onBack={() => showView('branches')} username={username} />
      ) : activeView === 'other-computers' ? (
        <OthersComputerContent
          onBack={() => showView('branches')}
          username={username}
          initialBranchId={focusBranchId}
        />
      ) : activeView === 'mto-status' ? (
        <MtoStatusContent roleId="ambassador" username={username} onBack={() => showView('branches')} />
      ) : activeView === 'settings' ? (
        <SettingsContent username={username} />
      ) : activeView === 'it-related-info' ? (
        <ItRelatedInfoContent />
      ) : activeView === 'preventive-schedule' ? (
        <PreventiveSchedule />
      ) : (
        <>
          {error && <p className="mb-5 rounded-lg border border-[#f2c5c2] bg-[#fff7f6] p-3 text-sm text-[#c2413b]" role="alert">{error}</p>}
          <div className="mb-4">
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-[#e09f1f]">Ambassador workspace</p>
            <h1 className="text-3xl font-bold text-[#102d54] sm:text-4xl">My branches</h1>
            <p className="mt-2 text-[#718096]">Branches assigned to you are listed below.</p>
          </div>
          <BranchDirectory title="All branches" onViewComputers={handleViewBranchComputers} />
        </>
      )}
    </DashboardLayout>
  )
}

export default AmbassadorDashboard