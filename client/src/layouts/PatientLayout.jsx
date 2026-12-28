import { useState } from 'react';
import { Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Bot } from 'lucide-react';
import PatientSidebar from '../components/layout/PatientSidebar';
import PortalHeader from '../components/layout/PortalHeader';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { useAuth } from '../context/AuthContext';

export default function PatientLayout() {
  const { role, user, logout, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  if (loading) return <LoadingSpinner message="Checking your session..." />;
  if (!user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}${location.hash}`);
    return <Navigate to={`/login?role=patient&redirect=${redirect}`} replace />;
  }
  if (role !== 'patient') {
    const roleHome = { doctor: '/doctor/dashboard', admin: '/admin/dashboard' };
    return <Navigate to={roleHome[role] || '/login'} replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:pl-64">
      <PatientSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} onLogout={logout} />
      <div className="flex min-w-0 flex-col">
        <PortalHeader
          title="Welcome back"
          user={user}
          role="patient"
          profilePath="/patient/profile"
          onMenuClick={() => setSidebarOpen(true)}
          notificationsPath="/patient/notifications"
        />
        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
        <button
          type="button"
          onClick={() => navigate('/patient/ai-assistant')}
          className="fixed bottom-6 right-6 flex items-center gap-2 rounded-full bg-primary-600 px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-primary-700"
        >
          <Bot className="h-5 w-5" />
          Ask MediAssist AI
        </button>
      </div>
    </div>
  );
}
