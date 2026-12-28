import { useState } from 'react';
import { Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import DoctorSidebar from '../components/layout/DoctorSidebar';
import PortalHeader from '../components/layout/PortalHeader';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { useAuth } from '../context/AuthContext';

export default function DoctorLayout() {
  const { role, user, logout, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  if (loading) return <LoadingSpinner message="Checking your session..." />;
  if (!user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}${location.hash}`);
    return <Navigate to={`/login?role=doctor&redirect=${redirect}`} replace />;
  }
  if (role !== 'doctor') {
    const roleHome = { patient: '/patient/dashboard', admin: '/admin/dashboard' };
    return <Navigate to={roleHome[role] || '/login'} replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:pl-64">
      <DoctorSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} onLogout={logout} />
      <div className="flex min-w-0 flex-col">
        <PortalHeader
          title="Doctor workspace"
          user={user}
          role="doctor"
          profilePath="/doctor/profile"
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
