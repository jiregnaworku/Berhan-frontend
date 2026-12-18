import { useEffect, useRef, useState } from 'react'
import {
  ComputerIcon,
  DashboardLayout,
  DocumentIcon,
  NetworkIcon,
  PreventiveIcon,
  SettingsIcon,
  ShieldIcon,
  SidebarButton,
} from '../../shared/components/DashboardLayout.jsx'
import { useDashboardToast } from '../../shared/components/dashboardToast.js'
import BranchDirectory from '../../shared/components/BranchDirectory.jsx'
import { MtoStatusContent } from '../../shared/components/MtoStatus.jsx'
import { fetchMtoOverview } from '../../shared/components/mtoStatusStore.js'
import SettingsContent from '../../shared/components/SettingsContent.jsx'
import { ComputerWorkbookContent } from '../ambassador/computerWorkbook.jsx'
import { NetworkContent } from '../ambassador/network.jsx'
import PreventiveOperation from '../service-desk-manager/priventive.jsx'
import { NetworkReportContent } from '../service-desk-manager/NetworkReport.jsx'

function MtoReportNotifications({ onPendingCount }) {
  const { notify } = useDashboardToast()
  const seenIds = useRef(null)

  useEffect(() => {
    let isMounted = true
    let hasLoadError = false

    async function refreshReports() {
      try {
        const { mtoStatuses } = await fetchMtoOverview()
        if (!isMounted) return

        const currentIds = new Set(mtoStatuses.map((status) => String(status.id)))
        if (seenIds.current) {
          const newCount = mtoStatuses.filter((status) => !seenIds.current.has(String(status.id))).length
          if (newCount > 0) {
            notify(`${newCount} new MTO ${newCount === 1 ? 'report has' : 'reports have'} arrived.`, 'success')
          }
        }
        seenIds.current = currentIds
        onPendingCount(mtoStatuses.filter((status) => status.reviewState === 'pending').length)
        hasLoadError = false
      } catch (loadError) {
        if (isMounted && !hasLoadError) notify(`Unable to check MTO reports. ${loadError.message}`)
        hasLoadError = true
      }
    }

    refreshReports()
    const intervalId = window.setInterval(refreshReports, 60000)

    return () => {
      isMounted = false
      window.clearInterval(intervalId)
    }
  }, [notify, onPendingCount])

  return null
}

function SectionHeadDashboard({ username }) {
  const [activeView, setActiveView] = useState(
    window.location.pathname.endsWith('/settings') ? 'settings' : 'branches',
  )
  const [pendingMtoCount, setPendingMtoCount] = useState(0)
  const navAction = (
    <div className="flex flex-col items-stretch gap-1.5">
      <SidebarButton active={activeView === 'network'} onClick={() => setActiveView('network')} icon={<NetworkIcon />}>
        Network Management
      </SidebarButton>
      <SidebarButton active={activeView === 'network-report'} onClick={() => setActiveView('network-report')} icon={<DocumentIcon />}>
        Network Report
      </SidebarButton>
      <SidebarButton active={activeView === 'computers'} onClick={() => setActiveView('computers')} icon={<ComputerIcon />}>
        Computer Reports
      </SidebarButton>
      <SidebarButton active={activeView === 'preventive'} onClick={() => setActiveView('preventive')} icon={<PreventiveIcon />}>
        Preventive Scheduling
      </SidebarButton>
      <SidebarButton active={activeView === 'mto'} onClick={() => setActiveView('mto')} icon={<ShieldIcon />}>
        MTO Reports
        {pendingMtoCount > 0 && (
          <span className="ml-2 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-bold text-[#102d54]">
            {pendingMtoCount}
          </span>
        )}
      </SidebarButton>
      <SidebarButton active={activeView === 'settings'} onClick={() => setActiveView('settings')} icon={<SettingsIcon />}>
        Settings
      </SidebarButton>
    </div>
  )

  return (
    <DashboardLayout
      roleId="section-head"
      username={username}
      navAction={navAction}
      dashboardActive={activeView === 'branches'}
      dashboardLabel="Branch Information"
    >
      {activeView === 'branches' ? (
        <BranchDirectory title="All branch information" />
      ) : activeView === 'network' ? (
        <NetworkContent username={username} roleId="section-head" />
      ) : activeView === 'network-report' ? (
        <NetworkReportContent username={username} onBack={() => setActiveView('branches')} />
      ) : activeView === 'computers' ? (
        <ComputerWorkbookContent username={username} roleId="section-head" onBack={() => setActiveView('branches')} />
      ) : activeView === 'preventive' ? (
        <PreventiveOperation />
      ) : activeView === 'mto' ? (
        <MtoStatusContent username={username} roleId="section-head" onBack={() => setActiveView('branches')} />
      ) : (
        <SettingsContent username={username} />
      )}
      <MtoReportNotifications onPendingCount={setPendingMtoCount} />
    </DashboardLayout>
  )
}

export default SectionHeadDashboard
