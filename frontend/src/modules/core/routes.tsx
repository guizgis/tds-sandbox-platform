import { Routes, Route } from 'react-router-dom';
import SandboxList from './pages/SandboxList';
import SandboxCreate from './pages/SandboxCreate';

export default function CoreRoutes() {
  return (
    <Routes>
      <Route path="/" element={<SandboxList />} />
      <Route path="new" element={<SandboxCreate />} />
    </Routes>
  );
}
