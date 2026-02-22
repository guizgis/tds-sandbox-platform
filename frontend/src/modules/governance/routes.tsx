import { Navigate, Route, Routes } from 'react-router-dom';
import { GovernanceContextProvider } from './context/GovernanceContext';
import AcceptanceFlowPage from './pages/AcceptanceFlowPage';
import AgentResiliencePage from './pages/AgentResiliencePage';
import GovernanceLayoutPage from './pages/GovernanceLayoutPage';
import GovernanceOverviewPage from './pages/GovernanceOverviewPage';
import LifecyclePage from './pages/LifecyclePage';
import MeteringBillingPage from './pages/MeteringBillingPage';
import MigrationGovernancePage from './pages/MigrationGovernancePage';
import PolicySimulationPage from './pages/PolicySimulationPage';
import SchedulerPage from './pages/SchedulerPage';
import SloGovernancePage from './pages/SloGovernancePage';

export default function GovernanceRoutes() {
  return (
    <GovernanceContextProvider>
      <Routes>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="console" element={<Navigate to="../overview" replace />} />
        <Route element={<GovernanceLayoutPage />}>
          <Route path="overview" element={<GovernanceOverviewPage />} />
          <Route path="acceptance" element={<AcceptanceFlowPage />} />
          <Route path="lifecycle" element={<LifecyclePage />} />
          <Route path="policy" element={<PolicySimulationPage />} />
          <Route path="slo" element={<SloGovernancePage />} />
          <Route path="metering" element={<MeteringBillingPage />} />
          <Route path="scheduler" element={<SchedulerPage />} />
          <Route path="agent" element={<AgentResiliencePage />} />
          <Route path="migration" element={<MigrationGovernancePage />} />
        </Route>
      </Routes>
    </GovernanceContextProvider>
  );
}
