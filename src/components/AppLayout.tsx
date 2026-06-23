import { Outlet } from 'react-router-dom';
import { Sidebar, MobileNav } from './Sidebar';

export function AppLayout() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-content">
        <Outlet />
      </div>
      <MobileNav />
    </div>
  );
}
