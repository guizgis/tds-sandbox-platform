import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider, App as AntdApp } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import CoreRoutes from './modules/core/routes';
import AuditRoutes from './modules/audit/routes';
import FederatedTaskList from './modules/federated/pages/FederatedTaskList';
import GovernanceRoutes from './modules/governance/routes';
import MainLayout from './shared/components/MainLayout';
import 'dayjs/locale/zh-cn';
import './index.css';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider 
        locale={zhCN}
        theme={{
          token: {
            colorPrimary: '#1677ff',
            borderRadius: 4,
            fontFamily: 'Inter, system-ui, sans-serif',
          },
        }}
      >
        <AntdApp>
          <Router>
            <Routes>
              <Route path="/" element={<MainLayout />}>
                <Route index element={<Navigate to="/sandboxes" replace />} />
                <Route path="sandboxes/*" element={<CoreRoutes />} />
                <Route path="federated" element={<FederatedTaskList />} />
                <Route path="audit/*" element={<AuditRoutes />} />
                <Route path="governance/*" element={<GovernanceRoutes />} />
              </Route>
            </Routes>
          </Router>
        </AntdApp>
      </ConfigProvider>
    </QueryClientProvider>
  );
}

export default App;
