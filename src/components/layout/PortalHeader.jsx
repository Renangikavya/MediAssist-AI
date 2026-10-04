import { Bell, Menu } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProfileMenu from './ProfileMenu';

export default function PortalHeader({ title, user, role, onMenuClick, notificationsPath, profilePath }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-100 bg-white px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button type="button" className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" onClick={onMenuClick} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
          {user?.patientId && <p className="text-xs text-slate-500">ID: {user.patientId}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {notificationsPath && (
          <Link to={notificationsPath} className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label="Notifications">
            <Bell className="h-5 w-5" />
            <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />
          </Link>
        )}
        {role && user && (
          <ProfileMenu role={role} user={user} profilePath={profilePath} />
        )}
      </div>
    </header>
  );
}
