import { Outlet } from 'react-router-dom';
import GovernanceWorkspace from '../components/GovernanceWorkspace';

export default function GovernanceLayoutPage() {
  return (
    <GovernanceWorkspace>
      <Outlet />
    </GovernanceWorkspace>
  );
}
