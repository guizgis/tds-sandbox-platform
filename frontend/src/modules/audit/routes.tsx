import { Routes, Route } from 'react-router-dom';
import AuditLog from './pages/AuditLog';
import ResultApproval from './pages/ResultApproval';

export default function AuditRoutes() {
  return (
    <Routes>
      <Route path="/" element={<AuditLog />} />
      <Route path="logs" element={<AuditLog />} />
      <Route path="results" element={<ResultApproval />} />
    </Routes>
  );
}
