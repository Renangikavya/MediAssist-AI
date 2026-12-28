import { useState } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import AdminSidebar from '../components/layout/AdminSidebar';
import PortalHeader from '../components/layout/PortalHeader';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout() {
  const { role, user, logout, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  if (loading) return <LoadingSpinner message="Checking your session..." />;
  if (!user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}${location.hash}`);
    return <Navigate to={`/login?role=admin&redirect=${redirect}`} replace />;
  }
  if (role !== 'admin') {
    const roleHome = { patient: '/patient/dashboard', doctor: '/doctor/dashboard' };
    return <Navigate to={roleHome[role] || '/login'} replace />;
  }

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
