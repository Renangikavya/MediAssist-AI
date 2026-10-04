import { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import AdminSidebar from '../components/layout/AdminSidebar';
import PortalHeader from '../components/layout/PortalHeader';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout() {
  const { role, user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (role !== 'admin') return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-slate-50 lg:pl-64">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} onLogout={logout} />
      <div className="flex min-w-0 flex-col">
        <PortalHeader title="Hospital administration" user={user} onMenuClick={() => setSidebarOpen(true)} notificationsPath="/admin/notifications" />
        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
